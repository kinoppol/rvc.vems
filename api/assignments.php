<?php
require_once '_bootstrap.php';
$user = Auth::require();

$m = method();

// GET — list all assignments
if ($m === 'GET') {
    $db   = Database::get();
    $stmt = $db->prepare(
        'SELECT a.item_id, u.id AS user_id, u.name AS user_name, u.dept
         FROM assignments a
         LEFT JOIN users u ON u.id = a.user_id'
    );
    $stmt->execute();
    ok(['assignments' => $stmt->fetchAll()]);
}

// PUT — reassign item to user
if ($m === 'PUT') {
    if (!Auth::isAdmin()) err('Forbidden', 403);

    $b      = body();
    $itemId = $b['item_id'] ?? '';
    $userId = isset($b['user_id']) && $b['user_id'] ? (int) $b['user_id'] : null;

    if (!$itemId) err('item_id required');

    $db   = Database::get();
    $stmt = $db->prepare(
        'INSERT INTO assignments (item_id, user_id, assigned_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), assigned_by = VALUES(assigned_by), assigned_at = NOW()'
    );
    $stmt->execute([$itemId, $userId, $user['id']]);

    $itemRow = $db->prepare('SELECT item_no, title FROM items WHERE id = ?');
    $itemRow->execute([$itemId]);
    $item  = $itemRow->fetch();
    $title = $item ? $item['item_no'] . ' ' . $item['title'] : $itemId;

    if ($userId) {
        $uRow = $db->prepare('SELECT name FROM users WHERE id = ?');
        $uRow->execute([$userId]);
        $uName = $uRow->fetchColumn() ?: '—';
        $detail = "มอบหมาย \"$title\" ให้ $uName";
    } else {
        $detail = "ยกเลิกการมอบหมาย \"$title\"";
    }

    auditLog($user['id'], $user['name'], 'assign', $itemId, $title, details: $detail);
    ok(['ok' => true]);
}

err('Method not allowed', 405);
