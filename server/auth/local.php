<?php

require_once __DIR__ . '/session.php';

function nb_normalize_email($email) {
  $email = trim(strtolower((string)$email));
  return $email;
}

function nb_is_valid_email($email) {
  if (!is_string($email)) return false;
  $email = trim($email);
  if ($email === '') return false;
  return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function nb_password_policy_ok($password) {
  if (!is_string($password)) return false;
  $password = (string)$password;
  // Минимум 8 символов — простой baseline.
  return strlen($password) >= 8;
}

function nb_local_register($email, $password, $name = null) {
  nb_db_migrate();
  $db = nb_db();

  $emailNorm = nb_normalize_email($email);
  if (!nb_is_valid_email($emailNorm)) {
    return [null, 'bad_email'];
  }
  if (!nb_password_policy_ok($password)) {
    return [null, 'weak_password'];
  }

  $now = nb_now_iso();

  $stmt = $db->prepare('SELECT id FROM users WHERE lower(email) = :email LIMIT 1');
  $stmt->execute([':email' => $emailNorm]);
  $existing = $stmt->fetch();
  if ($existing) {
    return [null, 'email_taken'];
  }

  $passwordHash = password_hash($password, PASSWORD_DEFAULT);
  if (!$passwordHash) {
    return [null, 'hash_failed'];
  }

  $ins = $db->prepare('INSERT INTO users (email, yandex_id, name, role, created_at, updated_at) VALUES (:email, NULL, :name, :role, :created_at, :updated_at)');
  $ins->execute([
    ':email' => $emailNorm,
    ':name' => $name ? (string)$name : null,
    ':role' => 'user',
    ':created_at' => $now,
    ':updated_at' => $now,
  ]);

  $userId = (int)$db->lastInsertId();

  $ins2 = $db->prepare('INSERT INTO local_auth (user_id, password_hash, created_at, updated_at) VALUES (:user_id, :password_hash, :created_at, :updated_at)');
  $ins2->execute([
    ':user_id' => $userId,
    ':password_hash' => $passwordHash,
    ':created_at' => $now,
    ':updated_at' => $now,
  ]);

  nb_create_session($userId);

  return [nb_current_user(), null];
}

function nb_local_login($email, $password) {
  nb_db_migrate();
  $db = nb_db();

  $emailNorm = nb_normalize_email($email);
  if (!nb_is_valid_email($emailNorm)) {
    return [null, 'bad_email'];
  }

  $stmt = $db->prepare('SELECT u.id, la.password_hash FROM users u JOIN local_auth la ON la.user_id = u.id WHERE lower(u.email) = :email LIMIT 1');
  $stmt->execute([':email' => $emailNorm]);
  $row = $stmt->fetch();
  if (!$row) {
    return [null, 'invalid_credentials'];
  }

  $ok = password_verify((string)$password, (string)$row['password_hash']);
  if (!$ok) {
    return [null, 'invalid_credentials'];
  }

  nb_create_session((int)$row['id']);
  return [nb_current_user(), null];
}

function nb_admin_list_users($limit = 200) {
  nb_db_migrate();
  $db = nb_db();

  $limit = (int)$limit;
  if ($limit < 1) $limit = 1;
  if ($limit > 500) $limit = 500;

  $sql = 'SELECT
      u.id,
      u.email,
      u.yandex_id,
      u.name,
      u.role,
      u.created_at,
      u.updated_at,
      CASE WHEN la.user_id IS NULL THEN 0 ELSE 1 END AS has_password
    FROM users u
    LEFT JOIN local_auth la ON la.user_id = u.id
    ORDER BY u.id DESC
    LIMIT ' . $limit;

  $stmt = $db->query($sql);
  $rows = $stmt->fetchAll();

  $out = [];
  foreach ($rows as $r) {
    $out[] = [
      'id' => (int)$r['id'],
      'email' => $r['email'],
      'yandexId' => $r['yandex_id'],
      'name' => $r['name'],
      'role' => $r['role'],
      'createdAt' => $r['created_at'],
      'updatedAt' => $r['updated_at'],
      'providers' => [
        'yandex' => !empty($r['yandex_id']),
        'password' => ((int)$r['has_password']) === 1,
      ],
    ];
  }

  return $out;
}

function nb_admin_users_count() {
  nb_db_migrate();
  $db = nb_db();
  $stmt = $db->query('SELECT COUNT(1) AS cnt FROM users');
  $row = $stmt->fetch();
  return (int)($row ? $row['cnt'] : 0);
}

function nb_admin_list_users_page($limit = 50, $offset = 0) {
  nb_db_migrate();
  $db = nb_db();

  $limit = (int)$limit;
  if ($limit < 1) $limit = 1;
  if ($limit > 200) $limit = 200;

  $offset = (int)$offset;
  if ($offset < 0) $offset = 0;

  $sql = 'SELECT
      u.id,
      u.email,
      u.yandex_id,
      u.name,
      u.role,
      u.created_at,
      u.updated_at,
      CASE WHEN la.user_id IS NULL THEN 0 ELSE 1 END AS has_password
    FROM users u
    LEFT JOIN local_auth la ON la.user_id = u.id
    ORDER BY u.id DESC
    LIMIT :limit OFFSET :offset';

  $stmt = $db->prepare($sql);
  $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
  $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
  $stmt->execute();
  $rows = $stmt->fetchAll();

  $out = [];
  foreach ($rows as $r) {
    $out[] = [
      'id' => (int)$r['id'],
      'email' => $r['email'],
      'yandexId' => $r['yandex_id'],
      'name' => $r['name'],
      'role' => $r['role'],
      'createdAt' => $r['created_at'],
      'updatedAt' => $r['updated_at'],
      'providers' => [
        'yandex' => !empty($r['yandex_id']),
        'password' => ((int)$r['has_password']) === 1,
      ],
    ];
  }

  return $out;
}

function nb_admin_seed_demo_users($count = 3) {
  nb_db_migrate();
  $db = nb_db();

  $count = (int)$count;
  if ($count < 1) $count = 1;
  if ($count > 20) $count = 20;

  $now = nb_now_iso();
  $created = 0;

  for ($i = 1; $i <= $count; $i++) {
    $suffix = substr(bin2hex(random_bytes(4)), 0, 8);
    $email = "demo-{$suffix}@nordic-builder.local";
    $name = "Demo User {$i}";

    $passwordHash = password_hash('demo12345', PASSWORD_DEFAULT);
    if (!$passwordHash) continue;

    try {
      $ins = $db->prepare('INSERT INTO users (email, yandex_id, name, role, created_at, updated_at) VALUES (:email, NULL, :name, :role, :created_at, :updated_at)');
      $ins->execute([
        ':email' => $email,
        ':name' => $name,
        ':role' => 'user',
        ':created_at' => $now,
        ':updated_at' => $now,
      ]);
      $userId = (int)$db->lastInsertId();

      $ins2 = $db->prepare('INSERT INTO local_auth (user_id, password_hash, created_at, updated_at) VALUES (:user_id, :password_hash, :created_at, :updated_at)');
      $ins2->execute([
        ':user_id' => $userId,
        ':password_hash' => $passwordHash,
        ':created_at' => $now,
        ':updated_at' => $now,
      ]);

      $created++;
    } catch (Throwable $e) {
      // ignore conflicts
    }
  }

  return $created;
}
