<?php

require_once __DIR__ . '/../auth/session.php';
require_once __DIR__ . '/config.php';

function nb_tg_bot_token() {
  $t = nb_env('NB_TG_BOT_TOKEN', '');
  if ($t) return $t;
  $cfg = nb_tg_read_config();
  return isset($cfg['botToken']) ? (string)$cfg['botToken'] : '';
}

function nb_tg_bot_username() {
  $u = nb_env('NB_TG_BOT_USERNAME', '');
  if ($u) return $u;
  $cfg = nb_tg_read_config();
  return isset($cfg['botUsername']) ? (string)$cfg['botUsername'] : '';
}

function nb_tg_webhook_secret() {
  $s = nb_env('NB_TG_WEBHOOK_SECRET', '');
  if ($s) return $s;
  $cfg = nb_tg_read_config();
  return isset($cfg['webhookSecret']) ? (string)$cfg['webhookSecret'] : '';
}

function nb_tg_is_configured() {
  $t = nb_tg_bot_token();
  return strlen($t) > 20;
}

function nb_tg_api_call($method, $params) {
  $token = nb_tg_bot_token();
  if (!$token) return [null, 'bot_not_configured'];

  $url = 'https://api.telegram.org/bot' . $token . '/' . $method;

  $raw = false;
  $err = null;
  $code = 0;

  if (function_exists('curl_init')) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($params));
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 5);
    curl_setopt($ch, CURLOPT_TIMEOUT, 12);

    $raw = curl_exec($ch);
    $err = curl_error($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($raw === false) {
      return [null, $err ? ('curl_' . $err) : 'curl_error'];
    }
  } else {
    $ctx = stream_context_create([
      'http' => [
        'method' => 'POST',
        'header' => "Content-Type: application/json\r\n",
        'content' => json_encode($params),
        'timeout' => 12,
      ],
    ]);
    $raw = @file_get_contents($url, false, $ctx);
    if ($raw === false) {
      return [null, 'http_error'];
    }
    // Best-effort status code parsing
    if (isset($http_response_header) && is_array($http_response_header)) {
      foreach ($http_response_header as $h) {
        if (preg_match('/^HTTP\/[0-9.]+\s+(\d+)/', $h, $m)) {
          $code = (int)$m[1];
          break;
        }
      }
    }
  }

  $json = json_decode($raw, true);
  if (!is_array($json)) {
    return [null, 'bad_json'];
  }

  if ($code >= 400 || empty($json['ok'])) {
    $desc = isset($json['description']) ? (string)$json['description'] : '';
    return [$json, $desc ? ('tg_' . $desc) : ('http_' . $code)];
  }

  return [$json, null];
}

function nb_tg_send_message($chatId, $text) {
  $params = [
    'chat_id' => $chatId,
    'text' => $text,
    'disable_web_page_preview' => true,
  ];
  return nb_tg_api_call('sendMessage', $params);
}
