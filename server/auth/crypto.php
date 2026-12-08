<?php

require_once __DIR__ . '/session.php';

function nb_base64url_encode($bin) {
  $b64 = base64_encode($bin);
  $b64 = str_replace(['+', '/', '='], ['-', '_', ''], $b64);
  return $b64;
}

function nb_base64url_decode($s) {
  $s = str_replace(['-', '_'], ['+', '/'], (string)$s);
  $pad = strlen($s) % 4;
  if ($pad) $s .= str_repeat('=', 4 - $pad);
  return base64_decode($s, true);
}

function nb_secret_key_bytes() {
  // Можно задать в окружении (рекомендовано): export NB_SECRET_KEY="..."
  // Поддерживаем base64/base64url и обычную строку.
  $raw = nb_env('NB_SECRET_KEY', 'dev-secret-change-me');
  $raw = trim((string)$raw);
  if ($raw === '') $raw = 'dev-secret-change-me';

  $bin = nb_base64url_decode($raw);
  if ($bin !== false && $bin !== null && strlen($bin) >= 16) {
    return hash('sha256', $bin, true);
  }

  $b64 = base64_decode($raw, true);
  if ($b64 !== false && $b64 !== null && strlen($b64) >= 16) {
    return hash('sha256', $b64, true);
  }

  return hash('sha256', $raw, true);
}

function nb_encrypt_secret($plaintext) {
  $plaintext = (string)$plaintext;
  $key = nb_secret_key_bytes();
  $iv = random_bytes(12);
  $tag = '';
  $cipher = openssl_encrypt($plaintext, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
  if ($cipher === false) return null;
  return nb_base64url_encode($iv . $tag . $cipher);
}

function nb_decrypt_secret($encoded) {
  $bin = nb_base64url_decode((string)$encoded);
  if ($bin === false || $bin === null) return null;
  if (strlen($bin) < 12 + 16 + 1) return null;

  $iv = substr($bin, 0, 12);
  $tag = substr($bin, 12, 16);
  $cipher = substr($bin, 28);
  $key = nb_secret_key_bytes();

  $plain = openssl_decrypt($cipher, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
  if ($plain === false) return null;
  return $plain;
}

function nb_new_endpoint_key() {
  return nb_base64url_encode(random_bytes(24));
}
