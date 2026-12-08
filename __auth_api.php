<?php

require_once __DIR__ . '/server/auth/yandex.php';
require_once __DIR__ . '/server/auth/session.php';
require_once __DIR__ . '/server/auth/purchases.php';
require_once __DIR__ . '/server/auth/local.php';
require_once __DIR__ . '/server/telegram/forms.php';
require_once __DIR__ . '/server/telegram/config.php';
require_once __DIR__ . '/server/telegram/api.php';
require_once __DIR__ . '/server/gigachat/config.php';
require_once __DIR__ . '/server/gigachat/api.php';

header('Cache-Control: no-store');

// Ensure we always return JSON for uncaught exceptions/fatal errors.
// Otherwise frontend may see "Unexpected end of JSON input".
$__nb_debug = ((string)nb_env('NB_DEBUG', '')) === '1';

$__nb_log_path = __DIR__ . '/server-data/auth-api-errors.log';
$__nb_log = function ($data) use ($__nb_log_path) {
  try {
    $ts = gmdate('c');
    $line = json_encode(['ts' => $ts] + (is_array($data) ? $data : ['msg' => (string)$data]), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if (!$line) $line = '{"ts":"' . $ts . '","msg":"log_failed"}';
    @file_put_contents($__nb_log_path, $line . "\n", FILE_APPEND | LOCK_EX);
  } catch (Throwable $e) {
    // ignore
  }
};

set_exception_handler(function ($e) use ($__nb_debug) {
  global $__nb_log;
  if (is_callable($__nb_log)) {
    try {
      $__nb_log([
        'kind' => 'exception',
        'action' => isset($GLOBALS['action']) ? (string)$GLOBALS['action'] : '',
        'method' => isset($_SERVER['REQUEST_METHOD']) ? (string)$_SERVER['REQUEST_METHOD'] : '',
        'uri' => isset($_SERVER['REQUEST_URI']) ? (string)$_SERVER['REQUEST_URI'] : '',
        'type' => is_object($e) ? get_class($e) : 'exception',
        'message' => is_object($e) && method_exists($e, 'getMessage') ? (string)$e->getMessage() : 'error',
      ]);
    } catch (Throwable $t) {
      // ignore
    }
  }

  if (!headers_sent()) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
  }
  $payload = ['ok' => false, 'error' => 'server_error'];
  if ($__nb_debug) {
    $payload['detail'] = [
      'type' => is_object($e) ? get_class($e) : 'exception',
      'message' => is_object($e) && method_exists($e, 'getMessage') ? $e->getMessage() : 'error',
    ];
  }
  echo json_encode($payload);
  exit;
});

register_shutdown_function(function () use ($__nb_debug) {
  $err = error_get_last();
  if (!$err || !is_array($err)) return;

  $type = (int)($err['type'] ?? 0);
  $fatalTypes = [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR];
  if (!in_array($type, $fatalTypes, true)) return;

  if (headers_sent()) return;

  global $__nb_log;
  if (is_callable($__nb_log)) {
    try {
      $__nb_log([
        'kind' => 'fatal',
        'action' => isset($GLOBALS['action']) ? (string)$GLOBALS['action'] : '',
        'method' => isset($_SERVER['REQUEST_METHOD']) ? (string)$_SERVER['REQUEST_METHOD'] : '',
        'uri' => isset($_SERVER['REQUEST_URI']) ? (string)$_SERVER['REQUEST_URI'] : '',
        'type' => (int)($err['type'] ?? 0),
        'message' => (string)($err['message'] ?? ''),
        'file' => (string)($err['file'] ?? ''),
        'line' => (int)($err['line'] ?? 0),
      ]);
    } catch (Throwable $t) {
      // ignore
    }
  }

  http_response_code(500);
  header('Content-Type: application/json; charset=utf-8');

  $payload = ['ok' => false, 'error' => 'server_error'];
  if ($__nb_debug) {
    $payload['detail'] = [
      'type' => $type,
      'message' => (string)($err['message'] ?? ''),
    ];
  }
  echo json_encode($payload);
});

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$action = $_GET['action'] ?? '';

// Allow POST JSON actions for mutating operations (safer with SameSite=Lax)
$raw = '';
$body = null;
if ($method === 'POST') {
  $raw = file_get_contents('php://input');
  $body = json_decode($raw ?: '{}', true);
  if (is_array($body) && isset($body['action']) && is_string($body['action'])) {
    $action = $body['action'];
  }
}

// Telegram webhook endpoint.
// NOTE: We route it through __auth_api.php to avoid hosting configs that 404/deny custom PHP entrypoints.
// Set Telegram webhook to: https://<host>/__auth_api.php?action=telegramWebhook
if ($action === 'telegramWebhook') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'method_not_allowed';
    exit;
  }

  $secret = nb_tg_webhook_secret();
  if ($secret) {
    $hdr = $_SERVER['HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN'] ?? '';
    if (!is_string($hdr) || $hdr !== $secret) {
      http_response_code(401);
      header('Content-Type: text/plain; charset=utf-8');
      echo 'unauthorized';
      exit;
    }
  }

  $update = is_array($body) ? $body : [];
  $message = isset($update['message']) && is_array($update['message']) ? $update['message'] : null;
  $text = $message && isset($message['text']) ? (string)$message['text'] : '';
  $chat = $message && isset($message['chat']) && is_array($message['chat']) ? $message['chat'] : null;

  if (!$chat || !isset($chat['id'])) {
    http_response_code(200);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'ok';
    exit;
  }

  $chatId = (string)$chat['id'];
  $cmd = trim($text);
  if (preg_match('/^\/start(\s+(.+))?$/u', $cmd, $m)) {
    $payload = '';
    if (isset($m[2])) {
      $payload = trim((string)$m[2]);
    }

    if (!$payload) {
      if (nb_tg_is_configured()) {
        nb_tg_send_message($chatId, "Привет! Чтобы подключиться к форме, откройте ссылку из редактора и нажмите Start.");
      }
      http_response_code(200);
      header('Content-Type: text/plain; charset=utf-8');
      echo 'ok';
      exit;
    }

    try {
      nb_db_migrate();
      $db = nb_db();
      [$ok, $res] = nb_tg_forms_subscribe_via_invite($db, $payload, $chat);
      if ($ok) {
        if (nb_tg_is_configured()) {
          nb_tg_send_message($chatId, "Готово! Подписка подключена. Теперь вы будете получать заявки с формы.");
        }
      } else {
        if (nb_tg_is_configured()) {
          nb_tg_send_message($chatId, "Не получилось подключить подписку: " . (string)$res);
        }
      }
    } catch (Throwable $e) {
      if (nb_tg_is_configured()) {
        nb_tg_send_message($chatId, "Ошибка на сервере. Попробуйте позже.");
      }
    }

    http_response_code(200);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'ok';
    exit;
  }

  http_response_code(200);
  header('Content-Type: text/plain; charset=utf-8');
  echo 'ok';
  exit;
}

// Public endpoint: allow cross-origin lead submit from exported sites.
// Use submitUrl: https://nordic-builder.ru/__auth_api.php?action=formSubmit
if ($action === 'formSubmit') {
  header('Access-Control-Allow-Origin: *');
  header('Access-Control-Allow-Methods: POST, OPTIONS');
  header('Access-Control-Allow-Headers: Content-Type');

  if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
  }

  if ($method !== 'POST') {
    nb_json_response(['ok' => false, 'error' => 'method_not_allowed'], 405);
  }

  $payload = is_array($body) ? $body : [];
  $formKey = isset($payload['formKey']) ? trim((string)$payload['formKey']) : '';
  if (!$formKey || !preg_match('/^[a-zA-Z0-9_\-]{6,80}$/', $formKey)) {
    nb_json_response(['ok' => false, 'error' => 'bad_form_key'], 400);
  }

  $fields = isset($payload['fields']) && is_array($payload['fields']) ? $payload['fields'] : [];
  $fieldLabels = isset($payload['fieldLabels']) && is_array($payload['fieldLabels']) ? $payload['fieldLabels'] : [];
  $pageUrl = isset($payload['pageUrl']) ? trim((string)$payload['pageUrl']) : '';
  $referrer = isset($payload['referrer']) ? trim((string)$payload['referrer']) : '';

  // Honeypot: if present and non-empty, silently accept but do not forward.
  $hp = '';
  if (isset($fields['company'])) {
    $hp = trim((string)$fields['company']);
  }
  if ($hp !== '') {
    nb_json_response(['ok' => true, 'sent' => 0]);
  }

  $ip = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? ($_SERVER['REMOTE_ADDR'] ?? '');
  $ip = is_string($ip) ? $ip : '';
  $minuteBucket = (int)floor(time() / 60);
  $maxPerMinute = 15;

  try {
    nb_db_migrate();
    $db = nb_db();

    // Rate-limit per formKey + IP.
    $stmt = $db->prepare('SELECT cnt FROM form_rate WHERE endpoint_key = ? AND ip = ? AND minute_bucket = ? LIMIT 1');
    $stmt->execute([$formKey, $ip, $minuteBucket]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    $cnt = 0;
    if ($row && isset($row['cnt'])) {
      $cnt = (int)$row['cnt'];
      $upd = $db->prepare('UPDATE form_rate SET cnt = cnt + 1 WHERE endpoint_key = ? AND ip = ? AND minute_bucket = ?');
      $upd->execute([$formKey, $ip, $minuteBucket]);
      $cnt++;
    } else {
      $ins = $db->prepare('INSERT INTO form_rate(endpoint_key, ip, minute_bucket, cnt) VALUES(?,?,?,1)');
      $ins->execute([$formKey, $ip, $minuteBucket]);
      $cnt = 1;
    }

    if ($cnt > $maxPerMinute) {
      nb_json_response(['ok' => false, 'error' => 'rate_limited'], 429);
    }

    $prettyLabel = function ($key) use ($fieldLabels) {
      $k = trim((string)$key);
      if ($k === '') return '';

      // Prefer client-provided labels (safe, no HTML in Telegram anyway).
      if (isset($fieldLabels[$k])) {
        $l = trim((string)$fieldLabels[$k]);
        if ($l !== '') return $l;
      }

      // Friendly defaults
      if ($k === 'name') return 'Имя';
      if ($k === 'phone') return 'Телефон';
      if ($k === 'message') return 'Сообщение';

      return $k;
    };

    $fieldLines = [];
    foreach ($fields as $k => $v) {
      $key = trim((string)$k);
      if ($key === '' || $key === 'company') continue;

      // Normalize value to string
      $val = '';
      if (is_array($v)) {
        // Flatten arrays like multi-select
        $tmp = [];
        foreach ($v as $vv) {
          $s = trim((string)$vv);
          if ($s !== '') $tmp[] = $s;
        }
        $val = implode(', ', $tmp);
      } else {
        $val = trim((string)$v);
      }

      if ($val === '') continue;
      $label = $prettyLabel($key);
      if ($label === '') continue;
      $fieldLines[] = $label . ': ' . $val;
    }

    $textParts = [];
    $textParts[] = 'Новая заявка (Nordic Builder)';
    $textParts[] = 'Время (UTC): ' . nb_now_iso();
    if ($pageUrl) $textParts[] = 'Страница: ' . $pageUrl;
    if ($referrer) $textParts[] = 'Реферер: ' . $referrer;
    $textParts[] = 'formKey: ' . $formKey;
    $textParts[] = '---';
    if (!empty($fieldLines)) {
      foreach ($fieldLines as $line) {
        $textParts[] = $line;
      }
    } else {
      $textParts[] = '(поля не заполнены)';
    }

    $text = implode("\n", $textParts);

    $sendRes = nb_tg_forms_send_lead_to_subscribers($db, $formKey, $text);
    if (!$sendRes['ok']) {
      nb_json_response(['ok' => false, 'error' => (string)$sendRes['error']], 503);
    }

    nb_json_response(['ok' => true, 'sent' => (int)$sendRes['sent']]);
  } catch (Throwable $e) {
    nb_json_response(['ok' => false, 'error' => 'server_error'], 500);
  }
}

if ($action === 'yandexStart') {
  nb_yandex_start();
}

if ($action === 'yandexCallback') {
  nb_yandex_callback();
}

if ($action === 'me') {
  header('Content-Type: application/json; charset=utf-8');
  $u = nb_current_user();
  $ent = null;
  if ($u && isset($u['id'])) {
    $ent = nb_get_entitlements((int)$u['id']);
  }
  echo json_encode(['ok' => true, 'user' => $u, 'entitlements' => $ent]);
  exit;
}

if ($action === 'logout') {
  header('Content-Type: application/json; charset=utf-8');

  // Удалим сессию из БД, если возможно
  if (!empty($_COOKIE['nb_session'])) {
    try {
      nb_db_migrate();
      $db = nb_db();
      $tokenHash = nb_hash_token($_COOKIE['nb_session']);
      $del = $db->prepare('DELETE FROM sessions WHERE token_hash = :token_hash');
      $del->execute([':token_hash' => $tokenHash]);
    } catch (Throwable $e) {
      // игнор
    }
  }

  nb_clear_session_cookie();
  echo json_encode(['ok' => true]);
  exit;
}

// Local auth: register (email/password)
if ($action === 'register') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  header('Content-Type: application/json; charset=utf-8');
  $email = is_array($body) && isset($body['email']) ? (string)$body['email'] : '';
  $password = is_array($body) && isset($body['password']) ? (string)$body['password'] : '';
  $name = is_array($body) && isset($body['name']) ? (string)$body['name'] : null;

  [$user, $err] = nb_local_register($email, $password, $name);
  if ($err) {
    $code = 400;
    if ($err === 'email_taken') $code = 409;
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $err]);
    exit;
  }

  $ent = null;
  if ($user && isset($user['id'])) {
    $ent = nb_get_entitlements((int)$user['id']);
  }
  echo json_encode(['ok' => true, 'user' => $user, 'entitlements' => $ent]);
  exit;
}

// Local auth: login (email/password)
if ($action === 'loginPassword') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  header('Content-Type: application/json; charset=utf-8');
  $email = is_array($body) && isset($body['email']) ? (string)$body['email'] : '';
  $password = is_array($body) && isset($body['password']) ? (string)$body['password'] : '';

  [$user, $err] = nb_local_login($email, $password);
  if ($err) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => $err]);
    exit;
  }

  $ent = null;
  if ($user && isset($user['id'])) {
    $ent = nb_get_entitlements((int)$user['id']);
  }
  echo json_encode(['ok' => true, 'user' => $user, 'entitlements' => $ent]);
  exit;
}

// Guest auth: create an anonymous session without registration.
// This enables per-user isolation (separate cookies) while keeping UX "no signup".
if ($action === 'guestLogin') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  header('Content-Type: application/json; charset=utf-8');

  // If already logged in, just return current user.
  $existing = nb_current_user();
  if ($existing) {
    echo json_encode(['ok' => true, 'user' => $existing]);
    exit;
  }

  $name = null;
  if (is_array($body) && isset($body['name'])) {
    $name = trim((string)$body['name']);
    if ($name === '') $name = null;
    if ($name !== null && strlen($name) > 80) {
      $name = substr($name, 0, 80);
    }
  }

  nb_db_migrate();
  $db = nb_db();
  $now = nb_now_iso();

  $ins = $db->prepare('INSERT INTO users (email, yandex_id, name, role, created_at, updated_at) VALUES (NULL, NULL, :name, :role, :created_at, :updated_at)');
  $ins->execute([
    ':name' => $name,
    ':role' => 'user',
    ':created_at' => $now,
    ':updated_at' => $now,
  ]);
  $userId = (int)$db->lastInsertId();

  nb_create_session($userId);
  $u = nb_current_user();
  echo json_encode(['ok' => true, 'user' => $u]);
  exit;
}

// Admin: login by shared secret (no registration flow)
if ($action === 'adminSecretLogin') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  header('Content-Type: application/json; charset=utf-8');
  if (!nb_admin_secret_is_configured()) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'admin_secret_not_configured']);
    exit;
  }

  $secret = is_array($body) && isset($body['secret']) ? (string)$body['secret'] : '';
  if (!nb_check_admin_secret($secret)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'invalid_credentials']);
    exit;
  }

  // Ensure an admin user exists in DB and create a session for it.
  nb_db_migrate();
  $db = nb_db();
  $adminEmail = (string)nb_env('NB_ADMIN_EMAIL', 'admin@nordic-builder.local');

  $stmt = $db->prepare('SELECT id FROM users WHERE lower(email) = :email LIMIT 1');
  $stmt->execute([':email' => strtolower(trim($adminEmail))]);
  $row = $stmt->fetch(PDO::FETCH_ASSOC);

  $userId = 0;
  $now = nb_now_iso();
  if ($row && isset($row['id'])) {
    $userId = (int)$row['id'];
    $upd = $db->prepare('UPDATE users SET role = :role, updated_at = :updated_at WHERE id = :id');
    $upd->execute([':role' => 'admin', ':updated_at' => $now, ':id' => $userId]);
  } else {
    $ins = $db->prepare('INSERT INTO users (email, yandex_id, name, role, created_at, updated_at) VALUES (:email, NULL, :name, :role, :created_at, :updated_at)');
    $ins->execute([
      ':email' => strtolower(trim($adminEmail)),
      ':name' => 'Admin',
      ':role' => 'admin',
      ':created_at' => $now,
      ':updated_at' => $now,
    ]);
    $userId = (int)$db->lastInsertId();
  }

  nb_create_session($userId);
  $u = nb_current_user();
  echo json_encode(['ok' => true, 'user' => $u]);
  exit;
}

// Admin-only: list users
if ($action === 'usersList') {
  $admin = nb_require_admin();
  $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
  $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
  $total = nb_admin_users_count();
  $list = nb_admin_list_users_page($limit, $offset);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['ok' => true, 'users' => $list, 'total' => $total, 'limit' => $limit, 'offset' => $offset]);
  exit;
}

// Admin-only: seed demo users for UI testing
if ($action === 'seedDemoUsers') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $admin = nb_require_admin();
  $count = 3;
  if (is_array($body) && isset($body['count'])) {
    $count = (int)$body['count'];
  }

  $created = nb_admin_seed_demo_users($count);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['ok' => true, 'created' => $created]);
  exit;
}

// Admin-only: mock grant PRO subscription (for testing paid blocks flow)
if ($action === 'grantPro') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $admin = nb_require_admin();

  $targetEmail = null;
  if (is_array($body) && isset($body['email']) && is_string($body['email'])) {
    $targetEmail = trim($body['email']);
  }

  $targetUserId = null;
  if ($targetEmail) {
    $target = nb_find_user_by_email($targetEmail);
    if (!$target) {
      http_response_code(404);
      header('Content-Type: application/json; charset=utf-8');
      echo json_encode(['ok' => false, 'error' => 'user_not_found']);
      exit;
    }
    $targetUserId = (int)$target['id'];
  } else {
    // default: grant to current admin
    $targetUserId = (int)$admin['id'];
  }

  nb_grant_pro($targetUserId, 'pro', 'paid');
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['ok' => true]);
  exit;
}

// Telegram lead-forms (shared Nordic bot)
if ($action === 'tgFormInfo') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $u = nb_require_user();
  $formKey = is_array($body) && isset($body['formKey']) ? trim((string)$body['formKey']) : '';
  if (!$formKey || !preg_match('/^[a-zA-Z0-9_\-]{6,80}$/', $formKey)) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_form_key']);
    exit;
  }

  nb_db_migrate();
  $db = nb_db();
  $subs = nb_tg_forms_list_subscribers($db, (int)$u['id'], $formKey);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => true,
    'formKey' => $formKey,
    'configured' => nb_tg_is_configured(),
    'botUsername' => (string)nb_tg_bot_username(),
    'subscribers' => $subs,
  ]);
  exit;
}

if ($action === 'tgFormTest') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $u = nb_require_user();
  $formKey = is_array($body) && isset($body['formKey']) ? trim((string)$body['formKey']) : '';
  if (!$formKey || !preg_match('/^[a-zA-Z0-9_\-]{6,80}$/', $formKey)) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_form_key']);
    exit;
  }

  $note = is_array($body) && isset($body['note']) ? trim((string)$body['note']) : '';
  if (strlen($note) > 500) $note = substr($note, 0, 500);

  nb_db_migrate();
  $db = nb_db();

  // Ensure ownership and then send.
  nb_tg_forms_ensure_owned_form($db, (int)$u['id'], $formKey);

  $textParts = [];
  $textParts[] = 'Тестовая заявка (Nordic Builder)';
  $textParts[] = 'Время (UTC): ' . nb_now_iso();
  $textParts[] = 'formKey: ' . $formKey;
  if ($note) {
    $textParts[] = 'Комментарий: ' . $note;
  }
  $textParts[] = '---';
  $textParts[] = 'Если вы видите это сообщение — доставка в Telegram работает.';
  $text = implode("\n", $textParts);

  $sendRes = nb_tg_forms_send_lead_to_subscribers($db, $formKey, $text);
  if (!$sendRes['ok']) {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => (string)$sendRes['error']]);
    exit;
  }

  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['ok' => true, 'sent' => (int)$sendRes['sent']], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($action === 'tgWebhookInfo') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  // Intentionally available to authenticated users (site owners) so they can self-diagnose.
  // Does NOT expose bot token.
  $u = nb_require_user();
  unset($u);

  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
  $xfp = $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '';
  if (is_string($xfp) && strtolower($xfp) === 'https') $https = true;
  $scheme = $https ? 'https' : 'http';
  $host = isset($_SERVER['HTTP_HOST']) ? (string)$_SERVER['HTTP_HOST'] : 'nordic-builder.ru';
  $base = $scheme . '://' . $host;
  $expectedWebhookUrl = rtrim($base, '/') . '/__auth_api.php?action=telegramWebhook';

  if (!nb_tg_is_configured()) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
      'ok' => true,
      'configured' => false,
      'expectedWebhookUrl' => $expectedWebhookUrl,
      'botUsername' => (string)nb_tg_bot_username(),
      'telegram' => null,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
  }

  [$json, $err] = nb_tg_api_call('getWebhookInfo', []);
  if ($err) {
    http_response_code(502);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => $err, 'telegram' => $json]);
    exit;
  }

  // Return only a safe subset.
  $res = is_array($json) && isset($json['result']) && is_array($json['result']) ? $json['result'] : [];
  $safe = [
    'url' => isset($res['url']) ? (string)$res['url'] : '',
    'pending_update_count' => isset($res['pending_update_count']) ? (int)$res['pending_update_count'] : 0,
    'last_error_date' => isset($res['last_error_date']) ? (int)$res['last_error_date'] : null,
    'last_error_message' => isset($res['last_error_message']) ? (string)$res['last_error_message'] : null,
  ];

  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => true,
    'configured' => true,
    'expectedWebhookUrl' => $expectedWebhookUrl,
    'botUsername' => (string)nb_tg_bot_username(),
    'telegram' => $safe,
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

// Admin-only: Telegram bot settings (server-side, NOT published to admin-state)
if ($action === 'adminTelegramConfigGet') {
  $admin = nb_require_admin();

  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
  $xfp = $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '';
  if (is_string($xfp) && strtolower($xfp) === 'https') $https = true;
  $scheme = $https ? 'https' : 'http';
  $host = isset($_SERVER['HTTP_HOST']) ? (string)$_SERVER['HTTP_HOST'] : 'nordic-builder.ru';
  $base = $scheme . '://' . $host;
  $webhookUrl = rtrim($base, '/') . '/__auth_api.php?action=telegramWebhook';

  $envToken = (string)nb_env('NB_TG_BOT_TOKEN', '');
  $envUser = (string)nb_env('NB_TG_BOT_USERNAME', '');
  $envSecret = (string)nb_env('NB_TG_WEBHOOK_SECRET', '');

  $cfg = nb_tg_read_config();
  $fileToken = isset($cfg['botToken']) ? (string)$cfg['botToken'] : '';
  $fileUser = isset($cfg['botUsername']) ? (string)$cfg['botUsername'] : '';
  $fileSecret = isset($cfg['webhookSecret']) ? (string)$cfg['webhookSecret'] : '';

  $source = 'none';
  if ($envToken || $envUser || $envSecret) {
    $source = 'env';
  } elseif (file_exists(nb_tg_config_path())) {
    $source = 'file';
  }

  $effectiveToken = (string)nb_tg_bot_token();
  $effectiveUser = (string)nb_tg_bot_username();
  $effectiveSecret = (string)nb_tg_webhook_secret();
  $tokenHint = '';
  if ($effectiveToken) {
    $tokenHint = '••••' . substr($effectiveToken, -4);
  }

  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => true,
    'configured' => nb_tg_is_configured(),
    'source' => $source,
    'envOverrides' => ($source === 'env'),
    'webhookUrl' => $webhookUrl,
    'botUsername' => $effectiveUser,
    'tokenHint' => $tokenHint,
    'webhookSecretSet' => strlen($effectiveSecret) > 0,
    'fileExists' => file_exists(nb_tg_config_path()),
    'file' => [
      'botUsername' => $fileUser,
      'tokenSet' => strlen($fileToken) > 0,
      'webhookSecretSet' => strlen($fileSecret) > 0,
    ],
    'env' => [
      'tokenSet' => strlen($envToken) > 0,
      'botUsernameSet' => strlen($envUser) > 0,
      'webhookSecretSet' => strlen($envSecret) > 0,
    ],
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($action === 'adminTelegramConfigSave') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $admin = nb_require_admin();

  $botToken = is_array($body) && isset($body['botToken']) ? trim((string)$body['botToken']) : '';
  $botUsername = is_array($body) && isset($body['botUsername']) ? trim((string)$body['botUsername']) : '';
  $webhookSecret = is_array($body) && isset($body['webhookSecret']) ? trim((string)$body['webhookSecret']) : '';

  // Merge behavior: empty fields do NOT overwrite existing values.
  // Use adminTelegramConfigDelete to clear everything.
  $existing = nb_tg_read_config();
  if ($botToken === '' && isset($existing['botToken']) && is_string($existing['botToken'])) {
    $botToken = trim((string)$existing['botToken']);
  }
  if ($botUsername === '' && isset($existing['botUsername']) && is_string($existing['botUsername'])) {
    $botUsername = trim((string)$existing['botUsername']);
  }
  if ($webhookSecret === '' && isset($existing['webhookSecret']) && is_string($existing['webhookSecret'])) {
    $webhookSecret = trim((string)$existing['webhookSecret']);
  }

  if ($botToken !== '' && strlen($botToken) < 20) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_bot_token']);
    exit;
  }

  if ($botUsername !== '' && !preg_match('/^[a-zA-Z0-9_]{5,64}$/', $botUsername)) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_bot_username']);
    exit;
  }

  $ok = nb_tg_write_config([
    'botToken' => $botToken,
    'botUsername' => $botUsername,
    'webhookSecret' => $webhookSecret,
  ]);

  if (!$ok) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'write_failed']);
    exit;
  }

  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => true,
    'configured' => nb_tg_is_configured(),
    'envOverrides' => (strlen((string)nb_env('NB_TG_BOT_TOKEN', '')) > 0 || strlen((string)nb_env('NB_TG_BOT_USERNAME', '')) > 0),
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($action === 'adminTelegramConfigDelete') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }
  $admin = nb_require_admin();
  $ok = nb_tg_delete_config();
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => 'delete_failed']);
  exit;
}

if ($action === 'adminTelegramWebhookSet') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $admin = nb_require_admin();
  if (!nb_tg_bot_token()) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bot_not_configured']);
    exit;
  }

  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
  $xfp = $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '';
  if (is_string($xfp) && strtolower($xfp) === 'https') $https = true;
  $scheme = $https ? 'https' : 'http';
  $host = isset($_SERVER['HTTP_HOST']) ? (string)$_SERVER['HTTP_HOST'] : 'nordic-builder.ru';
  $base = $scheme . '://' . $host;
  $webhookUrl = rtrim($base, '/') . '/__auth_api.php?action=telegramWebhook';

  $secret = (string)nb_tg_webhook_secret();
  $params = ['url' => $webhookUrl];
  if ($secret) {
    $params['secret_token'] = $secret;
  }

  [$json, $err] = nb_tg_api_call('setWebhook', $params);
  header('Content-Type: application/json; charset=utf-8');
  if ($err) {
    http_response_code(502);
    echo json_encode(['ok' => false, 'error' => $err, 'telegram' => $json]);
    exit;
  }
  echo json_encode(['ok' => true, 'webhookUrl' => $webhookUrl, 'telegram' => $json], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

// Admin-only: GigaChat settings (server-side, NOT published to admin-state)
if ($action === 'adminGigaChatConfigGet') {
  $admin = nb_require_admin();

  $envClientId = (string)nb_env('NB_GC_CLIENT_ID', '');
  $envScope = (string)nb_env('NB_GC_SCOPE', '');
  $envAuthKey = (string)nb_env('NB_GC_AUTH_KEY', '');

  $cfg = nb_gc_read_config();
  $fileClientId = isset($cfg['clientId']) ? (string)$cfg['clientId'] : '';
  $fileScope = isset($cfg['scope']) ? (string)$cfg['scope'] : '';
  $fileAuthKey = isset($cfg['authKey']) ? (string)$cfg['authKey'] : '';

  $source = 'none';
  if ($envClientId || $envScope || $envAuthKey) {
    $source = 'env';
  } elseif (file_exists(nb_gc_config_path())) {
    $source = 'file';
  }

  $effectiveClientId = (string)nb_gc_client_id();
  $effectiveScope = (string)nb_gc_scope();
  $effectiveAuthKey = (string)nb_gc_auth_key();

  $authKeyHint = '';
  if ($effectiveAuthKey) {
    $authKeyHint = '••••' . substr($effectiveAuthKey, -4);
  }

  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => true,
    'configured' => nb_gc_is_configured(),
    'source' => $source,
    'envOverrides' => ($source === 'env'),
    'clientId' => $effectiveClientId,
    'scope' => $effectiveScope,
    'authKeyHint' => $authKeyHint,
    'fileExists' => file_exists(nb_gc_config_path()),
    'file' => [
      'clientIdSet' => strlen($fileClientId) > 0,
      'scopeSet' => strlen($fileScope) > 0,
      'authKeySet' => strlen($fileAuthKey) > 0,
    ],
    'env' => [
      'clientIdSet' => strlen($envClientId) > 0,
      'scopeSet' => strlen($envScope) > 0,
      'authKeySet' => strlen($envAuthKey) > 0,
    ],
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($action === 'adminGigaChatConfigSave') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $admin = nb_require_admin();

  $clientId = is_array($body) && isset($body['clientId']) ? trim((string)$body['clientId']) : '';
  $scope = is_array($body) && isset($body['scope']) ? trim((string)$body['scope']) : '';
  $authKey = is_array($body) && isset($body['authKey']) ? trim((string)$body['authKey']) : '';

  // Merge behavior: empty fields do NOT overwrite existing values.
  $existing = nb_gc_read_config();
  if ($clientId === '' && isset($existing['clientId']) && is_string($existing['clientId'])) {
    $clientId = trim((string)$existing['clientId']);
  }
  if ($scope === '' && isset($existing['scope']) && is_string($existing['scope'])) {
    $scope = trim((string)$existing['scope']);
  }
  if ($authKey === '' && isset($existing['authKey']) && is_string($existing['authKey'])) {
    $authKey = trim((string)$existing['authKey']);
  }

  if ($clientId !== '' && strlen($clientId) < 6) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_client_id']);
    exit;
  }

  if ($authKey !== '' && strlen($authKey) < 10) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_auth_key']);
    exit;
  }

  $ok = nb_gc_write_config([
    'clientId' => $clientId,
    'scope' => $scope,
    'authKey' => $authKey,
  ]);

  if (!$ok) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'write_failed']);
    exit;
  }

  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => true,
    'configured' => nb_gc_is_configured(),
    'envOverrides' => (strlen((string)nb_env('NB_GC_CLIENT_ID', '')) > 0 || strlen((string)nb_env('NB_GC_AUTH_KEY', '')) > 0 || strlen((string)nb_env('NB_GC_SCOPE', '')) > 0),
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($action === 'adminGigaChatConfigDelete') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }
  $admin = nb_require_admin();
  $ok = nb_gc_delete_config();
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => 'delete_failed']);
  exit;
}

// AI: Generate SEO snippets via GigaChat
if ($action === 'aiSeoGenerate') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $u = nb_require_user();

  if (!nb_gc_is_configured()) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'gigachat_not_configured']);
    exit;
  }

  $input = isset($body['input']) && is_array($body['input']) ? $body['input'] : [];
  $target = isset($input['target']) ? (string)$input['target'] : 'both';
  if (!in_array($target, ['site', 'page', 'both'], true)) $target = 'both';
  $customPrompt = trim((string)($input['prompt'] ?? ''));
  if (strlen($customPrompt) > 1000) $customPrompt = substr($customPrompt, 0, 1000);

  $site = isset($input['site']) && is_array($input['site']) ? $input['site'] : [];
  $page = isset($input['page']) && is_array($input['page']) ? $input['page'] : [];

  $siteTitle = trim((string)($site['title'] ?? ''));
  $siteDescription = trim((string)($site['description'] ?? ''));
  $siteKeywords = $site['keywords'] ?? '';
  if (is_array($siteKeywords)) $siteKeywords = implode(', ', array_filter($siteKeywords));
  $siteKeywords = trim((string)$siteKeywords);
  $siteUrl = trim((string)($site['url'] ?? ''));
  $language = trim((string)($site['language'] ?? 'ru'));

  $pageTitle = trim((string)($page['title'] ?? ''));
  $pageDescription = trim((string)($page['description'] ?? ''));
  $pageKeywords = $page['keywords'] ?? '';
  if (is_array($pageKeywords)) $pageKeywords = implode(', ', array_filter($pageKeywords));
  $pageKeywords = trim((string)$pageKeywords);
  $pageSlug = trim((string)($page['slug'] ?? ''));
  $contentText = trim((string)($page['contentText'] ?? ''));
  if (strlen($contentText) > 4000) $contentText = substr($contentText, 0, 4000);

  $context = [
    'target' => $target,
    'site' => [
      'title' => $siteTitle,
      'description' => $siteDescription,
      'keywords' => $siteKeywords,
      'url' => $siteUrl,
      'language' => $language,
    ],
    'page' => [
      'title' => $pageTitle,
      'description' => $pageDescription,
      'keywords' => $pageKeywords,
      'slug' => $pageSlug,
      'contentText' => $contentText,
    ],
  ];

  $system = 'Ты SEO-ассистент для сайтов на русском языке. Отвечай только валидным JSON без Markdown и пояснений. Не выдумывай тематику — опирайся на контекст.';
  $userPrompt = "Сгенерируй SEO-данные строго по содержанию сайта. Главный источник — contentText (текст страницы).\n" .
    "Формат ответа (JSON): {\"site\":{\"title\":string,\"description\":string,\"keywords\":string[]},\"page\":{\"title\":string,\"description\":string,\"keywords\":string[],\"h1\":string}}.\n" .
    "Требования: title 10-60 символов, description 80-160, keywords 5-12 фраз. Если target=site, заполни только site; если target=page, только page; если both — оба.\n" .
    "Правила: (1) Используй смысл из contentText и текущих title/description. (2) Не описывай процесс настройки/SEO и не используй слова вроде «SEO», «настройки», «генерация», «админка», если их нет в contentText.\n" .
    "Если контент слишком общий или пустой — не выдумывай; опирайся на site.title/site.description или page.title/page.description.\n" .
    ($customPrompt !== '' ? "Пользовательский промпт: " . $customPrompt . "\n" : "") .
    "Ответ должен быть одним JSON-объектом без текста вне JSON.\n" .
    "Контекст (JSON): " . json_encode($context, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

  $messages = [
    ['role' => 'system', 'content' => $system],
    ['role' => 'user', 'content' => $userPrompt],
  ];

  [$ok, $resp] = nb_gc_chat_complete($messages, ['temperature' => 0.3, 'max_tokens' => 800]);
  if (!$ok) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => (string)$resp]);
    exit;
  }

  $content = '';
  if (isset($resp['choices'][0]['message']['content'])) {
    $content = (string)$resp['choices'][0]['message']['content'];
  } elseif (isset($resp['choices'][0]['message'])) {
    $content = (string)$resp['choices'][0]['message'];
  } elseif (isset($resp['result'])) {
    $content = (string)$resp['result'];
  }

  $rawContent = trim((string)$content);
  if (preg_match('/```(?:json)?\s*([\s\S]*?)\s*```/i', $rawContent, $m)) {
    $rawContent = trim((string)$m[1]);
  }

  $parsed = json_decode($rawContent, true);
  if (!is_array($parsed)) {
    $first = strpos($rawContent, '{');
    $last = strrpos($rawContent, '}');
    if ($first !== false && $last !== false && $last > $first) {
      $slice = substr($rawContent, $first, $last - $first + 1);
      $parsed = json_decode($slice, true);
    }
  }

  if (!is_array($parsed)) {
    header('Content-Type: application/json; charset=utf-8');
    $snippet = substr(preg_replace('/\s+/', ' ', $rawContent), 0, 400);
    echo json_encode(['ok' => false, 'error' => 'bad_ai_response', 'hint' => $snippet]);
    exit;
  }

  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['ok' => true, 'result' => $parsed], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($action === 'adminTelegramWebhookInfo') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }
  $admin = nb_require_admin();
  [$json, $err] = nb_tg_api_call('getWebhookInfo', []);
  header('Content-Type: application/json; charset=utf-8');
  if ($err) {
    http_response_code(502);
    echo json_encode(['ok' => false, 'error' => $err, 'telegram' => $json]);
    exit;
  }
  echo json_encode(['ok' => true, 'telegram' => $json], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($action === 'tgFormCreateInvite') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $u = nb_require_user();
  $formKey = is_array($body) && isset($body['formKey']) ? trim((string)$body['formKey']) : '';
  $note = is_array($body) && isset($body['note']) ? (string)$body['note'] : '';
  if (!$formKey || !preg_match('/^[a-zA-Z0-9_\-]{6,80}$/', $formKey)) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_form_key']);
    exit;
  }

  nb_db_migrate();
  $db = nb_db();
  $inv = nb_tg_forms_create_invite($db, (int)$u['id'], $formKey, $note);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => true,
    'formKey' => $formKey,
    'inviteCode' => (string)$inv['inviteCode'],
    'startLink' => (string)$inv['startLink'],
  ]);
  exit;
}

if ($action === 'tgFormRemoveSubscriber') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $u = nb_require_user();
  $formKey = is_array($body) && isset($body['formKey']) ? trim((string)$body['formKey']) : '';
  $subscriptionId = is_array($body) && isset($body['subscriptionId']) ? (int)$body['subscriptionId'] : 0;
  if (!$formKey || !preg_match('/^[a-zA-Z0-9_\-]{6,80}$/', $formKey) || $subscriptionId <= 0) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_request']);
    exit;
  }

  nb_db_migrate();
  $db = nb_db();
  $ok = nb_tg_forms_remove_subscription($db, (int)$u['id'], $formKey, $subscriptionId);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => 'not_found']);
  exit;
}

if ($action === 'tgFormInvitesList') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $u = nb_require_user();
  $formKey = is_array($body) && isset($body['formKey']) ? trim((string)$body['formKey']) : '';
  $limit = is_array($body) && isset($body['limit']) ? (int)$body['limit'] : 50;
  if (!$formKey || !preg_match('/^[a-zA-Z0-9_\-]{6,80}$/', $formKey)) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_form_key']);
    exit;
  }

  nb_db_migrate();
  $db = nb_db();
  $invites = nb_tg_forms_list_active_invites($db, (int)$u['id'], $formKey, $limit);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => true,
    'formKey' => $formKey,
    'botUsername' => (string)nb_tg_bot_username(),
    'invites' => $invites,
  ]);
  exit;
}

if ($action === 'tgFormInviteRevoke') {
  if ($method !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
  }

  $u = nb_require_user();
  $formKey = is_array($body) && isset($body['formKey']) ? trim((string)$body['formKey']) : '';
  $inviteId = is_array($body) && isset($body['inviteId']) ? (int)$body['inviteId'] : 0;
  if (!$formKey || !preg_match('/^[a-zA-Z0-9_\-]{6,80}$/', $formKey) || $inviteId <= 0) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'bad_request']);
    exit;
  }

  nb_db_migrate();
  $db = nb_db();
  $ok = nb_tg_forms_revoke_invite($db, (int)$u['id'], $formKey, $inviteId);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => 'not_found']);
  exit;
}

http_response_code(404);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['ok' => false, 'error' => 'not_found']);
