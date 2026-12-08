<?php

require_once __DIR__ . '/server/auth/session.php';
require_once __DIR__ . '/server/telegram/forms.php';
require_once __DIR__ . '/server/telegram/api.php';

header('Cache-Control: no-store');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'POST') {
  http_response_code(405);
  echo 'method_not_allowed';
  exit;
}

$secret = nb_tg_webhook_secret();
if ($secret) {
  $hdr = $_SERVER['HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN'] ?? '';
  if (!is_string($hdr) || $hdr !== $secret) {
    http_response_code(401);
    echo 'unauthorized';
    exit;
  }
}

$update = nb_read_json_body();

$message = isset($update['message']) && is_array($update['message']) ? $update['message'] : null;
$text = $message && isset($message['text']) ? (string)$message['text'] : '';
$chat = $message && isset($message['chat']) && is_array($message['chat']) ? $message['chat'] : null;

if (!$chat || !isset($chat['id'])) {
  http_response_code(200);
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
  echo 'ok';
  exit;
}

// Ignore everything else.
http_response_code(200);
echo 'ok';
