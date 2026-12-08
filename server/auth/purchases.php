<?php

require_once __DIR__ . '/db.php';

function nb_get_entitlements($userId) {
  nb_db_migrate();
  $db = nb_db();

  $stmt = $db->prepare('SELECT * FROM purchases WHERE user_id = :uid ORDER BY id DESC LIMIT 1');
  $stmt->execute([':uid' => $userId]);
  $p = $stmt->fetch();

  $status = $p ? (string)($p['status'] ?? 'none') : 'none';
  $plan = $p ? (string)($p['plan'] ?? '') : '';

  $isActive = in_array($status, ['paid', 'active'], true);
  $isPro = $isActive && ($plan === 'pro' || $plan === 'premium' || $plan === 'pro_month' || $plan === 'pro_year' || $plan === '');

  return [
    'subscription' => [
      'status' => $status,
      'plan' => $plan ?: null,
      'isActive' => $isActive,
      'isPro' => $isPro,
    ],
  ];
}

function nb_grant_pro($userId, $plan = 'pro', $status = 'paid') {
  nb_db_migrate();
  $db = nb_db();

  $now = gmdate('c');
  $stmt = $db->prepare('INSERT INTO purchases (user_id, provider, payment_id, status, plan, amount_rub, created_at, updated_at)
    VALUES (:user_id, :provider, :payment_id, :status, :plan, :amount_rub, :created_at, :updated_at)');
  $stmt->execute([
    ':user_id' => $userId,
    ':provider' => 'mock',
    ':payment_id' => 'mock-' . bin2hex(random_bytes(6)),
    ':status' => $status,
    ':plan' => $plan,
    ':amount_rub' => null,
    ':created_at' => $now,
    ':updated_at' => $now,
  ]);

  return true;
}

function nb_find_user_by_email($email) {
  nb_db_migrate();
  $db = nb_db();

  $stmt = $db->prepare('SELECT * FROM users WHERE lower(email) = lower(:email) LIMIT 1');
  $stmt->execute([':email' => $email]);
  $u = $stmt->fetch();
  return $u ?: null;
}
