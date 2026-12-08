<?php

require_once __DIR__ . '/../auth/db.php';
require_once __DIR__ . '/../auth/session.php';
require_once __DIR__ . '/api.php';

function nb_tg_random_code($len = 18) {
  $bytes = random_bytes((int)ceil($len * 0.75) + 2);
  $b64 = rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
  return substr($b64, 0, $len);
}

function nb_tg_sqlite_is_busy_error($e) {
  try {
    $msg = '';
    if (is_object($e) && method_exists($e, 'getMessage')) {
      $msg = (string)$e->getMessage();
    } elseif (is_string($e)) {
      $msg = $e;
    }
    $msg = strtolower($msg);
    return (strpos($msg, 'database is locked') !== false)
      || (strpos($msg, 'database is busy') !== false)
      || (strpos($msg, 'busy') !== false);
  } catch (Throwable $t) {
    return false;
  }
}

function nb_tg_forms_ensure_owned_form($db, $userId, $formKey) {
  $stmt = $db->prepare('SELECT form_key, owner_user_id FROM telegram_forms WHERE form_key = ? LIMIT 1');
  $stmt->execute([$formKey]);
  $row = $stmt->fetch(PDO::FETCH_ASSOC);

  if (!$row) {
    $ins = $db->prepare('INSERT INTO telegram_forms(form_key, owner_user_id, title, created_at, updated_at) VALUES(?,?,?,?,?)');
    $now = nb_now_iso();
    try {
      $ins->execute([$formKey, $userId, '', $now, $now]);
    } catch (Throwable $e) {
      if (nb_tg_sqlite_is_busy_error($e)) {
        nb_json_response(['ok' => false, 'error' => 'db_busy'], 503);
      }
      throw $e;
    }
    return;
  }

  if ((string)$row['owner_user_id'] !== (string)$userId) {
    nb_json_response(['ok' => false, 'error' => 'forbidden'], 403);
  }
}

function nb_tg_forms_list_subscribers($db, $userId, $formKey) {
  nb_tg_forms_ensure_owned_form($db, $userId, $formKey);

  $q = $db->prepare(
    'SELECT s.id, s.chat_id, s.invite_code, s.created_at, c.username, c.first_name, c.last_name, i.note ' .
    'FROM telegram_form_subscriptions s ' .
    'LEFT JOIN telegram_chats c ON c.chat_id = s.chat_id ' .
    'LEFT JOIN telegram_form_invites i ON i.invite_code = s.invite_code ' .
    'WHERE s.form_key = ? AND s.removed_at IS NULL ' .
    'ORDER BY s.created_at DESC'
  );
  $q->execute([$formKey]);
  $rows = $q->fetchAll(PDO::FETCH_ASSOC);

  $subs = [];
  foreach ($rows as $r) {
    $subs[] = [
      'id' => (int)$r['id'],
      'chatId' => (string)$r['chat_id'],
      'username' => $r['username'] ? (string)$r['username'] : null,
      'firstName' => $r['first_name'] ? (string)$r['first_name'] : null,
      'lastName' => $r['last_name'] ? (string)$r['last_name'] : null,
      'createdAt' => $r['created_at'] ? (string)$r['created_at'] : '',
      'inviteCode' => $r['invite_code'] ? (string)$r['invite_code'] : null,
      'inviteNote' => isset($r['note']) && $r['note'] ? (string)$r['note'] : null,
    ];
  }

  return $subs;
}

function nb_tg_forms_create_invite($db, $userId, $formKey, $note = '') {
  nb_tg_forms_ensure_owned_form($db, $userId, $formKey);

  $code = '';
  $now = nb_now_iso();
  $sawBusy = false;

  for ($i = 0; $i < 5; $i++) {
    $code = nb_tg_random_code(18);
    try {
      $ins = $db->prepare('INSERT INTO telegram_form_invites(form_key, invite_code, note, created_by_user_id, created_at) VALUES(?,?,?,?,?)');
      $ins->execute([$formKey, $code, (string)$note, $userId, $now]);
      break;
    } catch (Throwable $e) {
      if (nb_tg_sqlite_is_busy_error($e)) {
        $sawBusy = true;
        usleep(150000);
      }
      $code = '';
    }
  }

  if (!$code) {
    if ($sawBusy) {
      nb_json_response(['ok' => false, 'error' => 'db_busy'], 503);
    }
    nb_json_response(['ok' => false, 'error' => 'invite_create_failed'], 500);
  }

  $username = nb_tg_bot_username();
  $startLink = $username ? ('https://t.me/' . $username . '?start=' . $code) : '';

  return [
    'inviteCode' => $code,
    'startLink' => $startLink,
  ];
}

function nb_tg_forms_list_active_invites($db, $userId, $formKey, $limit = 50) {
  nb_tg_forms_ensure_owned_form($db, $userId, $formKey);

  $lim = (int)$limit;
  if ($lim < 1) $lim = 1;
  if ($lim > 200) $lim = 200;

  $q = $db->prepare(
    'SELECT id, invite_code, note, created_at ' .
    'FROM telegram_form_invites ' .
    'WHERE form_key = ? AND (revoked_at IS NULL OR revoked_at = "") ' .
    'ORDER BY created_at DESC ' .
    'LIMIT ' . $lim
  );
  $q->execute([(string)$formKey]);
  $rows = $q->fetchAll(PDO::FETCH_ASSOC);

  $username = nb_tg_bot_username();

  $out = [];
  foreach ($rows as $r) {
    $code = (string)($r['invite_code'] ?? '');
    $out[] = [
      'id' => (int)($r['id'] ?? 0),
      'inviteCode' => $code,
      'note' => isset($r['note']) ? (string)$r['note'] : '',
      'createdAt' => isset($r['created_at']) ? (string)$r['created_at'] : '',
      'startLink' => ($username && $code) ? ('https://t.me/' . $username . '?start=' . $code) : '',
    ];
  }

  return $out;
}

function nb_tg_forms_revoke_invite($db, $userId, $formKey, $inviteId) {
  nb_tg_forms_ensure_owned_form($db, $userId, $formKey);

  $id = (int)$inviteId;
  if ($id <= 0) return false;

  $q = $db->prepare('SELECT id FROM telegram_form_invites WHERE id = ? AND form_key = ? AND (revoked_at IS NULL OR revoked_at = "") LIMIT 1');
  $q->execute([$id, (string)$formKey]);
  $row = $q->fetch(PDO::FETCH_ASSOC);
  if (!$row) return false;

  $upd = $db->prepare('UPDATE telegram_form_invites SET revoked_at = ? WHERE id = ?');
  $upd->execute([nb_now_iso(), $id]);
  return true;
}

function nb_tg_forms_remove_subscription($db, $userId, $formKey, $subscriptionId) {
  nb_tg_forms_ensure_owned_form($db, $userId, $formKey);

  $q = $db->prepare('SELECT id FROM telegram_form_subscriptions WHERE id = ? AND form_key = ? AND removed_at IS NULL LIMIT 1');
  $q->execute([(int)$subscriptionId, $formKey]);
  $row = $q->fetch(PDO::FETCH_ASSOC);

  if (!$row) {
    return false;
  }

  $upd = $db->prepare('UPDATE telegram_form_subscriptions SET removed_at = ?, removed_by_user_id = ? WHERE id = ?');
  $upd->execute([nb_now_iso(), $userId, (int)$subscriptionId]);
  return true;
}

function nb_tg_forms_upsert_chat($db, $chat) {
  $chatId = isset($chat['id']) ? (string)$chat['id'] : '';
  if (!$chatId) return;

  $username = isset($chat['username']) ? (string)$chat['username'] : '';
  $first = isset($chat['first_name']) ? (string)$chat['first_name'] : '';
  $last = isset($chat['last_name']) ? (string)$chat['last_name'] : '';
  $now = nb_now_iso();

  $stmt = $db->prepare(
    'INSERT INTO telegram_chats(chat_id, username, first_name, last_name, last_seen_at) VALUES(?,?,?,?,?) ' .
    'ON CONFLICT(chat_id) DO UPDATE SET username=excluded.username, first_name=excluded.first_name, last_name=excluded.last_name, last_seen_at=excluded.last_seen_at'
  );
  $stmt->execute([$chatId, $username, $first, $last, $now]);
}

function nb_tg_forms_subscribe_via_invite($db, $inviteCode, $chat) {
  $q = $db->prepare('SELECT form_key, revoked_at FROM telegram_form_invites WHERE invite_code = ? LIMIT 1');
  $q->execute([(string)$inviteCode]);
  $inv = $q->fetch(PDO::FETCH_ASSOC);
  if (!$inv || !empty($inv['revoked_at'])) {
    return [false, 'invite_invalid'];
  }

  $formKey = (string)$inv['form_key'];
  if (!$formKey) return [false, 'invite_invalid'];

  nb_tg_forms_upsert_chat($db, $chat);

  $chatId = isset($chat['id']) ? (string)$chat['id'] : '';
  if (!$chatId) return [false, 'chat_missing'];

  try {
    $ins = $db->prepare('INSERT INTO telegram_form_subscriptions(form_key, chat_id, invite_code, created_at) VALUES(?,?,?,?)');
    $ins->execute([$formKey, $chatId, (string)$inviteCode, nb_now_iso()]);
  } catch (Exception $e) {
    // likely UNIQUE(form_key, chat_id)
  }

  return [true, $formKey];
}

function nb_tg_forms_send_lead_to_subscribers($db, $formKey, $text) {
  if (!nb_tg_is_configured()) {
    return ['ok' => false, 'error' => 'bot_not_configured', 'sent' => 0];
  }

  $q = $db->prepare('SELECT chat_id FROM telegram_form_subscriptions WHERE form_key = ? AND removed_at IS NULL');
  $q->execute([(string)$formKey]);
  $rows = $q->fetchAll(PDO::FETCH_ASSOC);

  $sent = 0;
  foreach ($rows as $r) {
    $chatId = (string)$r['chat_id'];
    if (!$chatId) continue;
    [$resp, $err] = nb_tg_send_message($chatId, $text);
    if (!$err) $sent++;
  }

  return ['ok' => true, 'sent' => $sent];
}
