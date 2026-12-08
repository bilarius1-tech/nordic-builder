<?php

require_once __DIR__ . '/config.php';

function nb_gc_uuid_v4() {
  $data = random_bytes(16);
  $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
  $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
  return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

function nb_gc_token_path() {
  return dirname(__DIR__, 2) . '/server-data/gigachat-token.json';
}

function nb_gc_read_token() {
  $path = nb_gc_token_path();
  if (!file_exists($path)) return null;
  $raw = @file_get_contents($path);
  $json = json_decode($raw ?: '{}', true);
  if (!is_array($json)) return null;
  $token = isset($json['access_token']) ? (string)$json['access_token'] : '';
  $expiresAt = isset($json['expires_at']) ? (int)$json['expires_at'] : 0;
  if (!$token || !$expiresAt) return null;
  if ($expiresAt < (time() + 60)) return null;
  return $token;
}

function nb_gc_write_token($token, $expiresAt) {
  $path = nb_gc_token_path();
  $dir = dirname($path);
  if (!is_dir($dir)) @mkdir($dir, 0775, true);
  $payload = json_encode([
    'access_token' => (string)$token,
    'expires_at' => (int)$expiresAt,
    'updatedAt' => gmdate('c'),
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  if ($payload === false) return false;
  $ok = @file_put_contents($path, $payload, LOCK_EX) !== false;
  if ($ok) @chmod($path, 0600);
  return $ok;
}

function nb_gc_http_request($url, $method, $headers, $body, $timeout = 25) {
  $ch = curl_init();
  curl_setopt($ch, CURLOPT_URL, $url);
  curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
  curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
  curl_setopt($ch, CURLOPT_TIMEOUT, $timeout);
  curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
  curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
  curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
  $verify = nb_gc_ssl_verify();
  curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $verify);
  curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $verify ? 2 : 0);
  $ca = nb_gc_ca_bundle();
  if ($ca) {
    curl_setopt($ch, CURLOPT_CAINFO, $ca);
  }

  $resp = curl_exec($ch);
  $err = curl_error($ch);
  $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);

  return [$code, $resp, $err];
}

function nb_gc_trim_body($body, $limit = 500) {
  $s = trim((string)($body ?? ''));
  if ($s === '') return '';
  if (strlen($s) <= $limit) return $s;
  return substr($s, 0, $limit) . '…';
}

function nb_gc_request_token() {
  if (!nb_gc_is_configured()) return [false, 'not_configured'];

  $clientId = nb_gc_client_id();
  $authKey = nb_gc_auth_key();
  $scope = nb_gc_scope();
  if (!$scope) $scope = 'GIGACHAT_API_PERS';

  $basic = '';
  $authKey = trim((string)$authKey);
  if ($authKey !== '') {
    $half = (int)(strlen($authKey) / 2);
    if ($half > 0 && strlen($authKey) % 2 === 0) {
      $first = substr($authKey, 0, $half);
      $second = substr($authKey, $half);
      if ($first === $second) {
        $authKey = $first;
      }
    }
  }

  if (strpos($authKey, ':') !== false) {
    $basic = base64_encode($authKey);
  } else {
    $decoded = base64_decode($authKey, true);
    if ($decoded && strpos($decoded, ':') !== false) {
      // already base64(clientId:secret)
      $basic = $authKey;
    } else {
      // treat as client secret
      $basic = base64_encode($clientId . ':' . $authKey);
    }
  }
  $rqUid = nb_gc_uuid_v4();

  $headers = [
    'Authorization: Basic ' . $basic,
    'RqUID: ' . $rqUid,
    'Content-Type: application/x-www-form-urlencoded',
    'Accept: application/json',
  ];

  $body = http_build_query(['scope' => $scope]);

  [$code, $resp, $err] = nb_gc_http_request('https://ngw.devices.sberbank.ru:9443/api/v2/oauth', 'POST', $headers, $body, 20);
  if ($err) return [false, 'oauth_error:' . $err];
  if ($code < 200 || $code >= 300) return [false, 'oauth_http_' . $code . ':' . nb_gc_trim_body($resp)];

  $json = json_decode($resp ?: '{}', true);
  if (!is_array($json) || empty($json['access_token'])) return [false, 'oauth_bad_response'];

  $token = (string)$json['access_token'];
  $expiresAt = 0;
  if (isset($json['expires_at'])) {
    $expiresAt = (int)$json['expires_at'];
    if ($expiresAt > 1000000000000) $expiresAt = (int)round($expiresAt / 1000); // ms to sec
  } elseif (isset($json['expires_in'])) {
    $expiresAt = time() + (int)$json['expires_in'];
  } else {
    $expiresAt = time() + 1500;
  }

  nb_gc_write_token($token, $expiresAt);
  return [true, $token];
}

function nb_gc_get_token() {
  $cached = nb_gc_read_token();
  if ($cached) return [true, $cached];
  return nb_gc_request_token();
}

function nb_gc_chat_complete($messages, $opts = []) {
  [$ok, $token] = nb_gc_get_token();
  if (!$ok) return [false, $token];

  $model = isset($opts['model']) ? (string)$opts['model'] : 'GigaChat';
  $temperature = isset($opts['temperature']) ? (float)$opts['temperature'] : 0.4;
  $maxTokens = isset($opts['max_tokens']) ? (int)$opts['max_tokens'] : 900;

  $payload = json_encode([
    'model' => $model,
    'temperature' => $temperature,
    'max_tokens' => $maxTokens,
    'messages' => is_array($messages) ? $messages : [],
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

  if ($payload === false) return [false, 'encode_failed'];

  $headers = [
    'Authorization: Bearer ' . $token,
    'Content-Type: application/json',
    'Accept: application/json',
  ];

  [$code, $resp, $err] = nb_gc_http_request('https://gigachat.devices.sberbank.ru/api/v1/chat/completions', 'POST', $headers, $payload, 45);
  if ($err) return [false, 'chat_error:' . $err];
  if ($code < 200 || $code >= 300) return [false, 'chat_http_' . $code . ':' . nb_gc_trim_body($resp)];

  $json = json_decode($resp ?: '{}', true);
  if (!is_array($json)) return [false, 'chat_bad_response'];
  return [true, $json];
}
