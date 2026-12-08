<?php

require_once __DIR__ . '/server/auth/session.php';
require_once __DIR__ . '/server/telegram/forms.php';

header('Cache-Control: no-store');

// Public endpoint: allow cross-origin POST from exported sites.
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
  http_response_code(204);
  exit;
}

if ($method !== 'POST') {
  nb_json_response(['ok' => false, 'error' => 'method_not_allowed'], 405);
}

$body = nb_read_json_body();
$action = isset($body['action']) && is_string($body['action']) ? $body['action'] : '';
if ($action !== 'submit') {
  nb_json_response(['ok' => false, 'error' => 'not_found'], 404);
}

$formKey = isset($body['formKey']) ? trim((string)$body['formKey']) : '';
if (!$formKey || !preg_match('/^[a-zA-Z0-9_\-]{6,80}$/', $formKey)) {
  nb_json_response(['ok' => false, 'error' => 'bad_form_key'], 400);
}

$fields = isset($body['fields']) && is_array($body['fields']) ? $body['fields'] : [];
$pageUrl = isset($body['pageUrl']) ? trim((string)$body['pageUrl']) : '';
$referrer = isset($body['referrer']) ? trim((string)$body['referrer']) : '';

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

  $name = isset($fields['name']) ? trim((string)$fields['name']) : '';
  $phone = isset($fields['phone']) ? trim((string)$fields['phone']) : '';
  $message = isset($fields['message']) ? trim((string)$fields['message']) : '';

  $textParts = [];
  $textParts[] = 'Новая заявка (Nordic Builder)';
  $textParts[] = 'Время (UTC): ' . nb_now_iso();
  if ($pageUrl) $textParts[] = 'Страница: ' . $pageUrl;
  if ($referrer) $textParts[] = 'Реферер: ' . $referrer;
  $textParts[] = 'formKey: ' . $formKey;
  $textParts[] = '---';
  if ($name) $textParts[] = 'Имя: ' . $name;
  if ($phone) $textParts[] = 'Телефон: ' . $phone;
  if ($message) $textParts[] = 'Сообщение: ' . $message;

  $text = implode("\n", $textParts);

  $sendRes = nb_tg_forms_send_lead_to_subscribers($db, $formKey, $text);
  if (!$sendRes['ok']) {
    nb_json_response(['ok' => false, 'error' => (string)$sendRes['error']], 503);
  }

  nb_json_response(['ok' => true, 'sent' => (int)$sendRes['sent']]);
} catch (Throwable $e) {
  nb_json_response(['ok' => false, 'error' => 'server_error'], 500);
}
