<?php
require_once '_bootstrap.php';

$action = $_GET['action'] ?? '';

// GET /api/auth.php?action=me
if (method() === 'GET' && $action === 'me') {
    ok(['user' => Auth::user()]);
}

// POST /api/auth.php?action=login
if (method() === 'POST' && $action === 'login') {
    $b        = body();
    $email    = trim($b['email'] ?? '');
    $password = $b['password'] ?? '';

    if (!$email || !$password) err('กรุณากรอกอีเมลและรหัสผ่าน');

    $db   = Database::get();
    $stmt = $db->prepare('SELECT * FROM users WHERE email = ? AND is_active = 1');
    $stmt->execute([$email]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($password, $row['password_hash'])) {
        err('อีเมลหรือรหัสผ่านไม่ถูกต้อง', 401);
    }

    $user = [
        'id'       => (int) $row['id'],
        'name'     => $row['name'],
        'role'     => $row['role'],
        'dept'     => $row['dept'],
        'email'    => $row['email'],
        'is_admin' => (bool) $row['is_admin'],
    ];
    Auth::login($user);
    auditLog($user['id'], $user['name'], 'login', details: 'เข้าสู่ระบบ');
    ok(['user' => $user]);
}

// POST /api/auth.php?action=logout
if (method() === 'POST' && $action === 'logout') {
    $u = Auth::user();
    if ($u) auditLog($u['id'], $u['name'], 'logout', details: 'ออกจากระบบ');
    Auth::logout();
    ok(['ok' => true]);
}

err('Not found', 404);
