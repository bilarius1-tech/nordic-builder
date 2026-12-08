<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/session.php';

function nb_base_url() {
  // Можно переопределить, если надо, через env.
  $env = nb_env('NB_BASE_URL');
  if ($env) return rtrim($env, '/');

  $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443)
    || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');
  $scheme = $isHttps ? 'https' : 'http';
  $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
  return $scheme . '://' . $host;
}

function nb_http_post_form($url, $fields) {
  $ch = curl_init($url);
  curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
  curl_setopt($ch, CURLOPT_POST, true);
  curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($fields));
  curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/x-www-form-urlencoded',
  ]);
  $body = curl_exec($ch);
  $err = curl_error($ch);
  $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);

  return [$code, $body, $err];
}

function nb_http_get_json($url, $headers = []) {
  $ch = curl_init($url);
  curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
  if ($headers) curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
  $body = curl_exec($ch);
  $err = curl_error($ch);
  $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);

  $data = null;
  if (is_string($body)) {
    $data = json_decode($body, true);
  }
  return [$code, $data, $body, $err];
}

function nb_yandex_client_id() {
  return nb_env('YANDEX_CLIENT_ID');
}

function nb_yandex_client_secret() {
  return nb_env('YANDEX_CLIENT_SECRET');
}

function nb_yandex_scope() {
  // Можно менять без релиза, через php-fpm env[YANDEX_SCOPE]
  // Примеры: "login:info", "login:email login:info", или "" (пусто).
  // По умолчанию не передаём scope вообще, чтобы не ловить invalid_scope
  // в приложениях, где доступы не включены.
  return nb_env('YANDEX_SCOPE', '');
}

function nb_yandex_redirect_uri() {
  // Этот URI должен совпадать с тем, что указан в Яндекс OAuth.
  // В вашем приложении настроено: https://nordic-builder.ru
  // Поэтому callback (code/state) прилетает на главную, а фронт прокидывает
  // параметры в /__auth_api.php?action=yandexCallback.
  return nb_base_url();
}

function nb_yandex_start() {
  $clientId = nb_yandex_client_id();
  if (!$clientId) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Yandex OAuth не настроен.\n";
    echo "Нужно задать env[YANDEX_CLIENT_ID] и env[YANDEX_CLIENT_SECRET] в php-fpm (pool www).\n";
    exit;
  }

  // state для CSRF. Храним в короткой cookie.
  $state = bin2hex(random_bytes(16));
  $p = nb_cookie_params();
  setcookie('nb_oauth_state', $state, [
    'expires' => time() + 600,
    'path' => $p['path'],
    'secure' => $p['secure'],
    'httponly' => true,
    'samesite' => 'Lax',
  ]);

  $params = [
    'response_type' => 'code',
    'client_id' => $clientId,
    'redirect_uri' => nb_yandex_redirect_uri(),
    'state' => $state,
  ];

  $scope = nb_yandex_scope();
  if (is_string($scope) && trim($scope) !== '') {
    $params['scope'] = trim($scope);
  }

  $url = 'https://oauth.yandex.ru/authorize?' . http_build_query($params);
  header('Location: ' . $url, true, 302);
  exit;
}

function nb_yandex_callback() {
  $clientId = nb_yandex_client_id();
  $clientSecret = nb_yandex_client_secret();
  if (!$clientId || !$clientSecret) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'YANDEX_CLIENT_ID / YANDEX_CLIENT_SECRET is not set';
    exit;
  }

  $code = $_GET['code'] ?? null;
  $state = $_GET['state'] ?? null;
  $cookieState = $_COOKIE['nb_oauth_state'] ?? null;

  if (!$code || !$state || !$cookieState || !hash_equals($cookieState, $state)) {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Invalid oauth state';
    exit;
  }

  // Обмен code на access_token
  [$status, $body, $err] = nb_http_post_form('https://oauth.yandex.ru/token', [
    'grant_type' => 'authorization_code',
    'code' => $code,
    'client_id' => $clientId,
    'client_secret' => $clientSecret,
    'redirect_uri' => nb_yandex_redirect_uri(),
  ]);

  if ($err) {
    http_response_code(502);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Token request error: ' . $err;
    exit;
  }

  $tokenData = json_decode($body, true);
  if ($status !== 200 || !is_array($tokenData) || empty($tokenData['access_token'])) {
    http_response_code(502);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Token request failed: ' . $body;
    exit;
  }

  $accessToken = $tokenData['access_token'];

  // Получаем инфо о пользователе
  $yandexId = null;
  $email = null;
  $name = null;

  // 1) Попробуем login.yandex.ru/info (требует scope login:info, email — login:email)
  [$uStatus, $userData, $rawBody, $uErr] = nb_http_get_json('https://login.yandex.ru/info?format=json', [
    'Authorization: OAuth ' . $accessToken,
  ]);

  if (!$uErr && $uStatus === 200 && is_array($userData) && !empty($userData['id'])) {
    $yandexId = (string)$userData['id'];
    $email = isset($userData['default_email']) ? (string)$userData['default_email'] : null;
    $name = isset($userData['real_name'])
      ? (string)$userData['real_name']
      : (isset($userData['display_name']) ? (string)$userData['display_name'] : null);
  }

  // 2) Фолбэк: tokeninfo (обычно доступен без специальных скоупов) — получим uid
  if (!$yandexId) {
    [$tiStatus, $tiData, $tiRaw, $tiErr] = nb_http_get_json('https://oauth.yandex.ru/tokeninfo?access_token=' . urlencode($accessToken));
    if ($tiErr || $tiStatus !== 200 || !is_array($tiData) || empty($tiData['uid'])) {
      http_response_code(502);
      header('Content-Type: text/plain; charset=utf-8');
      echo 'User identity failed';
      exit;
    }
    $yandexId = (string)$tiData['uid'];
  }

  nb_db_migrate();
  $db = nb_db();

  $now = nb_now_iso();

  // Upsert пользователя
  $stmt = $db->prepare('SELECT * FROM users WHERE yandex_id = :yid LIMIT 1');
  $stmt->execute([':yid' => $yandexId]);
  $existing = $stmt->fetch();

  $adminEmail = nb_env('NB_ADMIN_EMAIL', 'admin@nordic-builder.local');

  if ($existing) {
    $role = $existing['role'];
    // Если email совпадает с админским — повышаем роль.
    if ($email && strtolower($email) === strtolower($adminEmail)) {
      $role = 'admin';
    }

    $upd = $db->prepare('UPDATE users SET email = :email, name = :name, role = :role, updated_at = :updated_at WHERE id = :id');
    $upd->execute([
      ':email' => $email,
      ':name' => $name,
      ':role' => $role,
      ':updated_at' => $now,
      ':id' => $existing['id'],
    ]);

    $userId = (int)$existing['id'];
  } else {
    $role = 'user';
    if ($email && strtolower($email) === strtolower($adminEmail)) {
      $role = 'admin';
    }

    $ins = $db->prepare('INSERT INTO users (email, yandex_id, name, role, created_at, updated_at) VALUES (:email, :yandex_id, :name, :role, :created_at, :updated_at)');
    $ins->execute([
      ':email' => $email,
      ':yandex_id' => $yandexId,
      ':name' => $name,
      ':role' => $role,
      ':created_at' => $now,
      ':updated_at' => $now,
    ]);

    $userId = (int)$db->lastInsertId();
  }

  nb_create_session($userId);

  // чистим state
  $p = nb_cookie_params();
  setcookie('nb_oauth_state', '', [
    'expires' => time() - 3600,
    'path' => $p['path'],
    'secure' => $p['secure'],
    'httponly' => true,
    'samesite' => 'Lax',
  ]);

  // редирект в кабинет
  header('Location: ' . nb_base_url() . '/account', true, 302);
  exit;
}
