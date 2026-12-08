<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/crypto.php';

function nb_tg_get_endpoint_for_user($userId) {
  nb_db_migrate();
  $db = nb_db();

  $stmt = $db->prepare('SELECT * FROM telegram_endpoints WHERE user_id = :uid LIMIT 1');
  $stmt->execute([':uid' => (int)$userId]);
  $row = $stmt->fetch();
  return $row ?: null;
}

function nb_tg_get_endpoint_by_key($endpointKey) {
  nb_db_migrate();
  $db = nb_db();

  $stmt = $db->prepare('SELECT * FROM telegram_endpoints WHERE endpoint_key = :k LIMIT 1');
  $stmt->execute([':k' => (string)$endpointKey]);
  $row = $stmt->fetch();
  return $row ?: null;
}

function nb_tg_public_view($row) {
  if (!$row) return null;
  return [
    'configured' => true,
    'endpointKey' => (string)$row['endpoint_key'],
    'title' => $row['title'] !== null ? (string)$row['title'] : null,
    'chatId' => (string)$row['chat_id'],
    'tokenHint' => $row['token_hint'] !== null ? (string)$row['token_hint'] : null,
    'createdAt' => (string)$row['created_at'],
    'updatedAt' => (string)$row['updated_at'],
  ];
}

function nb_tg_upsert_for_user($userId, $title, $chatId, $botToken, $rotateKey = false) {
  nb_db_migrate();
  $db = nb_db();

  $userId = (int)$userId;
  $title = $title !== null ? trim((string)$title) : null;
  $chatId = trim((string)$chatId);
  $botToken = trim((string)$botToken);

  if ($chatId === '') return [null, 'bad_chat_id'];
  if ($botToken === '') return [null, 'bad_token'];

  $enc = nb_encrypt_secret($botToken);
  if (!$enc) return [null, 'encrypt_failed'];

  $hint = null;
  if (strlen($botToken) >= 8) {
    $hint = '…' . substr($botToken, -4);
  }

  $now = nb_now_iso();

  $existing = nb_tg_get_endpoint_for_user($userId);
  if ($existing) {
    $endpointKey = (string)$existing['endpoint_key'];
    if ($rotateKey) {
      $endpointKey = nb_new_endpoint_key();
    }

    $upd = $db->prepare('UPDATE telegram_endpoints
      SET endpoint_key = :endpoint_key,
          title = :title,
          chat_id = :chat_id,
          bot_token_enc = :bot_token_enc,
          token_hint = :token_hint,
          updated_at = :updated_at
      WHERE user_id = :uid');
    $upd->execute([
      ':endpoint_key' => $endpointKey,
      ':title' => $title,
      ':chat_id' => $chatId,
      ':bot_token_enc' => $enc,
      ':token_hint' => $hint,
      ':updated_at' => $now,
      ':uid' => $userId,
    ]);

    return [nb_tg_get_endpoint_for_user($userId), null];
  }

  $endpointKey = nb_new_endpoint_key();

  $ins = $db->prepare('INSERT INTO telegram_endpoints (user_id, endpoint_key, title, chat_id, bot_token_enc, token_hint, created_at, updated_at)
    VALUES (:uid, :endpoint_key, :title, :chat_id, :bot_token_enc, :token_hint, :created_at, :updated_at)');
  $ins->execute([
    ':uid' => $userId,
    ':endpoint_key' => $endpointKey,
    ':title' => $title,
    ':chat_id' => $chatId,
    ':bot_token_enc' => $enc,
    ':token_hint' => $hint,
    ':created_at' => $now,
    ':updated_at' => $now,
  ]);

  return [nb_tg_get_endpoint_for_user($userId), null];
}

function nb_tg_rotate_key($userId) {
  nb_db_migrate();
  $db = nb_db();

  $existing = nb_tg_get_endpoint_for_user((int)$userId);
  if (!$existing) return [null, 'not_configured'];

  $newKey = nb_new_endpoint_key();
  $upd = $db->prepare('UPDATE telegram_endpoints SET endpoint_key = :k, updated_at = :u WHERE user_id = :uid');
  $upd->execute([
    ':k' => $newKey,
    ':u' => nb_now_iso(),
    ':uid' => (int)$userId,
  ]);

  return [nb_tg_get_endpoint_for_user((int)$userId), null];
}

function nb_tg_delete_for_user($userId) {
  nb_db_migrate();
  $db = nb_db();

  $del = $db->prepare('DELETE FROM telegram_endpoints WHERE user_id = :uid');
  $del->execute([':uid' => (int)$userId]);
  return true;
}

function nb_tg_get_token_plain($row) {
  if (!$row) return null;
  $enc = (string)($row['bot_token_enc'] ?? '');
  if ($enc === '') return null;
  return nb_decrypt_secret($enc);
}
