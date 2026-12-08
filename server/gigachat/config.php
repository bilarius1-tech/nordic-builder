<?php

// Server-only GigaChat configuration stored outside webroot.
// Env vars (NB_GC_*) still take precedence over this file.

function nb_gc_config_path() {
  return dirname(__DIR__, 2) . '/server-data/gigachat-config.json';
}

function nb_gc_read_config() {
  if (isset($GLOBALS['__nb_gc_config_cache']) && is_array($GLOBALS['__nb_gc_config_cache'])) {
    return $GLOBALS['__nb_gc_config_cache'];
  }

  $path = nb_gc_config_path();
  if (!file_exists($path)) {
    $GLOBALS['__nb_gc_config_cache'] = [];
    return $GLOBALS['__nb_gc_config_cache'];
  }

  $raw = @file_get_contents($path);
  $json = json_decode($raw ?: '{}', true);
  if (!is_array($json)) $json = [];

  $cfg = [];
  if (isset($json['clientId']) && is_string($json['clientId'])) $cfg['clientId'] = trim($json['clientId']);
  if (isset($json['scope']) && is_string($json['scope'])) $cfg['scope'] = trim($json['scope']);
  if (isset($json['authKey']) && is_string($json['authKey'])) $cfg['authKey'] = trim($json['authKey']);
  if (isset($json['sslVerify'])) $cfg['sslVerify'] = (bool)$json['sslVerify'];
  if (isset($json['caBundle']) && is_string($json['caBundle'])) $cfg['caBundle'] = trim($json['caBundle']);

  $GLOBALS['__nb_gc_config_cache'] = $cfg;
  return $GLOBALS['__nb_gc_config_cache'];
}

function nb_gc_reset_config_cache() {
  unset($GLOBALS['__nb_gc_config_cache']);
}

function nb_gc_write_config($cfg) {
  $cfg = is_array($cfg) ? $cfg : [];

  $out = [
    'updatedAt' => gmdate('c'),
    'clientId' => isset($cfg['clientId']) ? (string)$cfg['clientId'] : '',
    'scope' => isset($cfg['scope']) ? (string)$cfg['scope'] : '',
    'authKey' => isset($cfg['authKey']) ? (string)$cfg['authKey'] : '',
  ];

  $path = nb_gc_config_path();
  $dir = dirname($path);
  if (!is_dir($dir)) {
    @mkdir($dir, 0775, true);
  }

  $json = json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  if ($json === false) return false;

  $ok = @file_put_contents($path, $json, LOCK_EX) !== false;
  if (!$ok) return false;

  @chmod($path, 0600);
  nb_gc_reset_config_cache();

  return true;
}

function nb_gc_delete_config() {
  $path = nb_gc_config_path();
  if (file_exists($path)) {
    return @unlink($path);
  }
  return true;
}

function nb_gc_client_id() {
  $v = nb_env('NB_GC_CLIENT_ID', '');
  if ($v) return (string)$v;
  $cfg = nb_gc_read_config();
  return isset($cfg['clientId']) ? (string)$cfg['clientId'] : '';
}

function nb_gc_scope() {
  $v = nb_env('NB_GC_SCOPE', '');
  if ($v) return (string)$v;
  $cfg = nb_gc_read_config();
  return isset($cfg['scope']) ? (string)$cfg['scope'] : '';
}

function nb_gc_auth_key() {
  $v = nb_env('NB_GC_AUTH_KEY', '');
  if ($v) return (string)$v;
  $cfg = nb_gc_read_config();
  return isset($cfg['authKey']) ? (string)$cfg['authKey'] : '';
}

function nb_gc_is_configured() {
  $clientId = nb_gc_client_id();
  $authKey = nb_gc_auth_key();
  return strlen($clientId) >= 6 && strlen($authKey) >= 10;
}

function nb_gc_ssl_verify() {
  $env = nb_env('NB_GC_SSL_VERIFY', '');
  if ($env !== '') {
    return !in_array(strtolower(trim((string)$env)), ['0', 'false', 'no', 'off'], true);
  }
  $cfg = nb_gc_read_config();
  if (isset($cfg['sslVerify'])) return (bool)$cfg['sslVerify'];
  return true;
}

function nb_gc_ca_bundle() {
  $env = nb_env('NB_GC_CA_BUNDLE', '');
  if ($env) return (string)$env;
  $cfg = nb_gc_read_config();
  if (isset($cfg['caBundle']) && is_string($cfg['caBundle'])) return (string)$cfg['caBundle'];
  return '';
}
