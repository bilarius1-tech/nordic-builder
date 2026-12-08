<?php

require_once __DIR__ . '/db.php';

function nb_now_iso() {
  return gmdate('c');
}

function nb_env($key, $fallback = null) {
  $v = getenv($key);
  if ($v === false || $v === '') return $fallback;
  return $v;
}

function nb_cookie_params() {
  $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443)
    || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');

  $sameSite = (string)nb_env('NB_SESSION_SAMESITE', 'Lax');
  $sameSite = ucfirst(strtolower(trim($sameSite)));
  if (!in_array($sameSite, ['Lax', 'Strict', 'None'], true)) {
    $sameSite = 'Lax';
  }

  // Browsers require Secure when SameSite=None.
  if ($sameSite === 'None') {
    $isHttps = true;
  }

  return [
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => $sameSite,
    'path' => '/',
  ];
}

function nb_hash_token($token) {
  // Серверный pepper, чтобы даже при утечке SQLite токены нельзя было использовать.
  $pepper = nb_env('NB_SESSION_PEPPER', 'dev-pepper-change-me');
  return hash('sha256', $pepper . '|' . $token);
}

function nb_new_session_token() {
  return bin2hex(random_bytes(32));
}

function nb_set_session_cookie($token, $expiresAtIso) {
  $p = nb_cookie_params();
  $expiresTs = strtotime($expiresAtIso);
  setcookie('nb_session', $token, [
    'expires' => $expiresTs,
    'path' => $p['path'],
    'secure' => $p['secure'],
    'httponly' => $p['httponly'],
    'samesite' => $p['samesite'],
  ]);
}

function nb_clear_session_cookie() {
  $p = nb_cookie_params();
  setcookie('nb_session', '', [
    'expires' => time() - 3600,
    'path' => $p['path'],
    'secure' => $p['secure'],
    'httponly' => $p['httponly'],
    'samesite' => $p['samesite'],
  ]);
}

function nb_create_session($userId, $ttlSeconds = 1209600 /* 14 дней */) {
  nb_db_migrate();
  $db = nb_db();

  $token = nb_new_session_token();
  $tokenHash = nb_hash_token($token);
  $createdAt = nb_now_iso();
  $expiresAt = gmdate('c', time() + $ttlSeconds);

  $stmt = $db->prepare('INSERT INTO sessions (user_id, token_hash, created_at, expires_at) VALUES (:user_id, :token_hash, :created_at, :expires_at)');
  $stmt->execute([
    ':user_id' => $userId,
    ':token_hash' => $tokenHash,
    ':created_at' => $createdAt,
    ':expires_at' => $expiresAt,
  ]);

  nb_set_session_cookie($token, $expiresAt);

  return [
    'token' => $token,
    'expiresAt' => $expiresAt,
  ];
}

function nb_current_user() {
  nb_db_migrate();
  $db = nb_db();

  if (empty($_COOKIE['nb_session'])) return null;
  $token = $_COOKIE['nb_session'];
  if (!is_string($token) || strlen($token) < 16) return null;

  $tokenHash = nb_hash_token($token);

  $stmt = $db->prepare('SELECT s.user_id, s.expires_at, u.id, u.email, u.yandex_id, u.name, u.role
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = :token_hash
    LIMIT 1');
  $stmt->execute([':token_hash' => $tokenHash]);
  $row = $stmt->fetch();
  if (!$row) return null;

  if (strtotime($row['expires_at']) < time()) {
    // сессия истекла — убираем
    $del = $db->prepare('DELETE FROM sessions WHERE token_hash = :token_hash');
    $del->execute([':token_hash' => $tokenHash]);
    nb_clear_session_cookie();
    return null;
  }

  return [
    'id' => (int)$row['id'],
    'email' => $row['email'],
    'yandexId' => $row['yandex_id'],
    'name' => $row['name'],
    'role' => $row['role'],
  ];
}

function nb_require_user() {
  $u = nb_current_user();
  if (!$u) {
    http_response_code(401);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'unauthorized']);
    exit;
  }
  return $u;
}

function nb_require_admin() {
  $u = nb_require_user();
  if (($u['role'] ?? 'user') !== 'admin') {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'forbidden']);
    exit;
  }
  return $u;
}

function nb_json_response($data, $statusCode = 200) {
  http_response_code((int)$statusCode);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($data);
  exit;
}

function nb_read_json_body() {
  $raw = file_get_contents('php://input');
  $body = json_decode($raw ?: '{}', true);
  return is_array($body) ? $body : [];
}

function nb_admin_secret_path() {
  return dirname(__DIR__, 2) . '/server-data/admin-secret.txt';
}

function nb_admin_secret_expected() {
  $v = nb_env('NB_ADMIN_SECRET', '');
  if (is_string($v) && $v !== '') return trim($v);

  $path = nb_admin_secret_path();
  if (!file_exists($path)) return '';
  $raw = @file_get_contents($path);
  if ($raw === false) return '';
  return trim((string)$raw);
}

function nb_admin_secret_is_configured() {
  $s = nb_admin_secret_expected();
  return is_string($s) && strlen($s) >= 16;
}

function nb_check_admin_secret($provided) {
  $provided = is_string($provided) ? trim($provided) : '';
  $expected = nb_admin_secret_expected();
  if (!$expected || strlen($expected) < 16) return false;
  if ($provided === '' || strlen($provided) < 8) return false;
  return hash_equals((string)$expected, (string)$provided);
}
