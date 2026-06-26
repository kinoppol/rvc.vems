<?php
require_once '_bootstrap.php';
Auth::require();

$limit  = min((int) ($_GET['limit'] ?? 50), 200);
$offset = (int) ($_GET['offset'] ?? 0);
$filter = $_GET['action_filter'] ?? '';

$db = Database::get();

$where  = '';
$vals   = [];
if ($filter && in_array($filter, ['save','edit','assign','user','login','logout'])) {
    $where  = 'WHERE action = ?';
    $vals[] = $filter;
}

$stmt = $db->prepare("SELECT * FROM audit_log $where ORDER BY created_at DESC LIMIT ? OFFSET ?");
$stmt->execute([...$vals, $limit, $offset]);
$rows = $stmt->fetchAll();

ok(['log' => $rows, 'total' => count($rows)]);
