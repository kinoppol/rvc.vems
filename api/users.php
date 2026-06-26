<?php
require_once '_bootstrap.php';
$user = Auth::require();

$m = method();

// GET — list users with stats
if ($m === 'GET') {
    $year  = preg_replace('/\D/', '', $_GET['year'] ?? '2569');
    $db    = Database::get();
    $stmt  = $db->prepare(
        'SELECT
           u.id, u.name, u.role, u.dept, u.email, u.is_admin, u.is_active,
           COUNT(DISTINCT a.item_id) AS items,
           COUNT(DISTINCT CASE WHEN s.status = \'done\' THEN s.item_id END) AS done_count
         FROM users u
         LEFT JOIN assignments a ON a.user_id = u.id
         LEFT JOIN submissions s ON s.item_id = a.item_id AND s.fiscal_year = ?
         WHERE u.is_active = 1
         GROUP BY u.id
         ORDER BY u.name'
    );
    $stmt->execute([$year]);
    $rows = array_map(fn($r) => [
        'id'       => (int) $r['id'],
        'name'     => $r['name'],
        'role'     => $r['role'],
        'dept'     => $r['dept'],
        'email'    => $r['email'],
        'is_admin' => (bool) $r['is_admin'],
        'items'    => (int) $r['items'],
        'done'     => (int) $r['done_count'],
    ], $stmt->fetchAll());

    ok(['users' => $rows]);
}

// POST — create user (admin only)
if ($m === 'POST') {
    if (!Auth::isAdmin()) err('Forbidden', 403);

    $b    = body();
    $name = trim($b['name'] ?? '');
    $role = trim($b['role'] ?? 'เจ้าหน้าที่');
    $dept = trim($b['dept'] ?? '');
    $email = trim($b['email'] ?? '');
    $password = $b['password'] ?? '';

    if (!$name || !$email || !$password) err('ข้อมูลไม่ครบถ้วน');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) err('รูปแบบอีเมลไม่ถูกต้อง');
    if (strlen($password) < 6) err('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');

    $db   = Database::get();
    $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

    try {
        $db->prepare(
            'INSERT INTO users (name, role, dept, email, password_hash) VALUES (?, ?, ?, ?, ?)'
        )->execute([$name, $role, $dept, $email, $hash]);
    } catch (PDOException $e) {
        if (str_contains($e->getMessage(), 'Duplicate')) {
            err('อีเมลนี้มีในระบบแล้ว');
        }
        throw $e;
    }

    $newId = (int) $db->lastInsertId();
    auditLog($user['id'], $user['name'], 'user', details: "เพิ่มผู้ใช้งาน: $name");
    ok(['id' => $newId, 'ok' => true], 201);
}

// PUT — update user
if ($m === 'PUT') {
    if (!Auth::isAdmin()) err('Forbidden', 403);

    $b      = body();
    $id     = (int) ($b['id'] ?? 0);
    $name   = trim($b['name'] ?? '');
    $role   = trim($b['role'] ?? '');
    $dept   = trim($b['dept'] ?? '');
    $email  = trim($b['email'] ?? '');

    if (!$id || !$name || !$email) err('ข้อมูลไม่ครบถ้วน');

    $db   = Database::get();
    $sets = ['name = ?', 'role = ?', 'dept = ?', 'email = ?'];
    $vals = [$name, $role, $dept, $email];

    if (!empty($b['password'])) {
        if (strlen($b['password']) < 6) err('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
        $sets[] = 'password_hash = ?';
        $vals[] = password_hash($b['password'], PASSWORD_BCRYPT, ['cost' => 12]);
    }

    $vals[] = $id;
    $db->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')
       ->execute($vals);

    auditLog($user['id'], $user['name'], 'user', details: "แก้ไขข้อมูลผู้ใช้: $name");
    ok(['ok' => true]);
}

// DELETE — soft delete
if ($m === 'DELETE') {
    if (!Auth::isAdmin()) err('Forbidden', 403);

    $id = (int) ($_GET['id'] ?? 0);
    if (!$id || $id === $user['id']) err('ไม่สามารถลบได้');

    $db = Database::get();
    $db->prepare('UPDATE users SET is_active = 0 WHERE id = ?')->execute([$id]);

    auditLog($user['id'], $user['name'], 'user', details: "ปิดใช้งานผู้ใช้ ID: $id");
    ok(['ok' => true]);
}

err('Method not allowed', 405);
