<?php

// Server-only Telegram bot configuration stored outside webroot.
// Env vars (NB_TG_*) still take precedence over this file.

function nb_tg_config_path() {
  // Keep secrets outside published assets.
  return dirname(__DIR__, 2) . '/server-data/telegram-config.json';
}

function nb_tg_read_config() {
  if (isset($GLOBALS['__nb_tg_config_cache']) && is_array($GLOBALS['__nb_tg_config_cache'])) {
    return $GLOBALS['__nb_tg_config_cache'];
  }

  $path = nb_tg_config_path();
  if (!file_exists($path)) {
    $GLOBALS['__nb_tg_config_cache'] = [];
    return $GLOBALS['__nb_tg_config_cache'];
  }

  $raw = @file_get_contents($path);
  $json = json_decode($raw ?: '{}', true);
  if (!is_array($json)) $json = [];

  $cfg = [];
  if (isset($json['botToken']) && is_string($json['botToken'])) $cfg['botToken'] = trim($json['botToken']);
  if (isset($json['botUsername']) && is_string($json['botUsername'])) $cfg['botUsername'] = trim($json['botUsername']);
  if (isset($json['webhookSecret']) && is_string($json['webhookSecret'])) $cfg['webhookSecret'] = trim($json['webhookSecret']);

  $GLOBALS['__nb_tg_config_cache'] = $cfg;
  return $GLOBALS['__nb_tg_config_cache'];
}

function nb_tg_reset_config_cache() {
  unset($GLOBALS['__nb_tg_config_cache']);
}

function nb_tg_write_config($cfg) {
  $cfg = is_array($cfg) ? $cfg : [];

  $out = [
    'updatedAt' => gmdate('c'),
    'botToken' => isset($cfg['botToken']) ? (string)$cfg['botToken'] : '',
    'botUsername' => isset($cfg['botUsername']) ? (string)$cfg['botUsername'] : '',
    'webhookSecret' => isset($cfg['webhookSecret']) ? (string)$cfg['webhookSecret'] : '',
  ];

  $path = nb_tg_config_path();
  $dir = dirname($path);
  if (!is_dir($dir)) {
    @mkdir($dir, 0775, true);
  }

  $json = json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  if ($json === false) return false;

  $ok = @file_put_contents($path, $json, LOCK_EX) !== false;
  if (!$ok) return false;

  // Best-effort: keep file private.
  @chmod($path, 0600);

  // Reset cache for current request (so subsequent reads see new values)
  nb_tg_reset_config_cache();

  return true;
}

function nb_tg_delete_config() {
  $path = nb_tg_config_path();
  if (file_exists($path)) {
    return @unlink($path);
  }
  return true;
}
