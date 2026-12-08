<?php

function nb_db_path() {
  // Храним SQLite вне dist, в корне проекта.
  return __DIR__ . '/../../server-data/nordic.sqlite';
}

function nb_db() {
  static $pdo = null;
  if ($pdo) return $pdo;

  $dbFile = nb_db_path();
  $dir = dirname($dbFile);
  if (!is_dir($dir)) {
    @mkdir($dir, 0775, true);
  }

  $pdo = new PDO('sqlite:' . $dbFile);
  $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
  $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

  // Практичные настройки для SQLite
  $pdo->exec('PRAGMA foreign_keys = ON');
  $pdo->exec('PRAGMA journal_mode = WAL');
  $pdo->exec('PRAGMA synchronous = NORMAL');
  // Дадим SQLite время подождать, если база кратковременно занята.
  $pdo->exec('PRAGMA busy_timeout = 5000');

  return $pdo;
}

function nb_db_migrate() {
  $db = nb_db();

  $db->exec('CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    yandex_id TEXT UNIQUE,
    name TEXT,
    role TEXT NOT NULL DEFAULT "user",
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )');

  $db->exec('CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  )');

  // Email/password авторизация (локальные креды), отдельно от OAuth.
  $db->exec('CREATE TABLE IF NOT EXISTS local_auth (
    user_id INTEGER PRIMARY KEY,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  )');

  $db->exec('CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash)');
  $db->exec('CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)');

  $db->exec('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');

  $db->exec('CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    provider TEXT NOT NULL DEFAULT "yookassa",
    payment_id TEXT,
    status TEXT NOT NULL DEFAULT "none",
    plan TEXT,
    amount_rub INTEGER,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  )');

  $db->exec('CREATE INDEX IF NOT EXISTS idx_purchases_user_id ON purchases(user_id)');

  // Telegram endpoints для форм (1 endpoint на пользователя).
  $db->exec('CREATE TABLE IF NOT EXISTS telegram_endpoints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    endpoint_key TEXT NOT NULL UNIQUE,
    title TEXT,
    chat_id TEXT NOT NULL,
    bot_token_enc TEXT NOT NULL,
    token_hint TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  )');

  $db->exec('CREATE INDEX IF NOT EXISTS idx_telegram_endpoints_user_id ON telegram_endpoints(user_id)');
  $db->exec('CREATE INDEX IF NOT EXISTS idx_telegram_endpoints_key ON telegram_endpoints(endpoint_key)');

  // Простейший rate-limit для формы: по ключу и IP в минутном бакете.
  $db->exec('CREATE TABLE IF NOT EXISTS form_rate (
    endpoint_key TEXT NOT NULL,
    ip TEXT NOT NULL,
    minute_bucket INTEGER NOT NULL,
    cnt INTEGER NOT NULL,
    PRIMARY KEY (endpoint_key, ip, minute_bucket)
  )');

  // === Shared-bot Telegram формы (Craftum-like flow) ===
  // Формы живут в проекте (client-side), но сервер хранит подписчиков по form_key.
  $db->exec('CREATE TABLE IF NOT EXISTS telegram_forms (
    form_key TEXT PRIMARY KEY,
    owner_user_id INTEGER NOT NULL,
    title TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(owner_user_id) REFERENCES users(id) ON DELETE CASCADE
  )');
  $db->exec('CREATE INDEX IF NOT EXISTS idx_telegram_forms_owner ON telegram_forms(owner_user_id)');

  $db->exec('CREATE TABLE IF NOT EXISTS telegram_form_invites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    form_key TEXT NOT NULL,
    invite_code TEXT NOT NULL UNIQUE,
    note TEXT,
    created_by_user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    revoked_at TEXT,
    FOREIGN KEY(form_key) REFERENCES telegram_forms(form_key) ON DELETE CASCADE,
    FOREIGN KEY(created_by_user_id) REFERENCES users(id) ON DELETE CASCADE
  )');
  $db->exec('CREATE INDEX IF NOT EXISTS idx_tg_invites_form_key ON telegram_form_invites(form_key)');

  $db->exec('CREATE TABLE IF NOT EXISTS telegram_chats (
    chat_id TEXT PRIMARY KEY,
    username TEXT,
    first_name TEXT,
    last_name TEXT,
    last_seen_at TEXT NOT NULL
  )');

  $db->exec('CREATE TABLE IF NOT EXISTS telegram_form_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    form_key TEXT NOT NULL,
    chat_id TEXT NOT NULL,
    invite_code TEXT,
    created_at TEXT NOT NULL,
    removed_at TEXT,
    removed_by_user_id INTEGER,
    UNIQUE(form_key, chat_id),
    FOREIGN KEY(form_key) REFERENCES telegram_forms(form_key) ON DELETE CASCADE,
    FOREIGN KEY(chat_id) REFERENCES telegram_chats(chat_id) ON DELETE CASCADE,
    FOREIGN KEY(removed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
  )');
  $db->exec('CREATE INDEX IF NOT EXISTS idx_tg_subs_form_key ON telegram_form_subscriptions(form_key)');
  $db->exec('CREATE INDEX IF NOT EXISTS idx_tg_subs_chat_id ON telegram_form_subscriptions(chat_id)');
}
