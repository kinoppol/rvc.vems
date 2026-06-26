<?php
require_once '_bootstrap.php';
Auth::require();

$round = (int) ($_GET['round'] ?? 1);
$year  = preg_replace('/\D/', '', $_GET['year'] ?? '2569');
if (!in_array($round, [1, 2])) $round = 1;

$db = Database::get();

// Counts per status for the given round & year
$stmt = $db->prepare(
    'SELECT s.status, COUNT(*) AS cnt
     FROM submissions s
     WHERE s.round = ? AND s.fiscal_year = ?
     GROUP BY s.status'
);
$stmt->execute([$round, $year]);
$counts = ['done' => 0, 'pending' => 0, 'overdue' => 0, 'none' => 0];
foreach ($stmt->fetchAll() as $row) {
    $counts[$row['status']] = (int) $row['cnt'];
}

$total = array_sum($counts);
$pct   = $total > 0 ? round($counts['done'] / $total * 100) : 0;

// Per-group progress
$groups = [];
foreach ([1, 2] as $g) {
    $st = $db->prepare(
        'SELECT s.status, COUNT(*) AS cnt
         FROM submissions s
         JOIN items i ON i.id = s.item_id
         WHERE i.item_group = ? AND s.round = ? AND s.fiscal_year = ?
         GROUP BY s.status'
    );
    $st->execute([$g, $round, $year]);
    $gc = ['done' => 0, 'pending' => 0, 'overdue' => 0, 'none' => 0];
    foreach ($st->fetchAll() as $r) $gc[$r['status']] = (int) $r['cnt'];
    $groups[$g] = $gc;
}

// Recent activity
$actStmt = $db->prepare(
    'SELECT user_name, action, item_title, round, created_at
     FROM audit_log
     WHERE action IN (\'save\',\'edit\',\'assign\',\'user\')
     ORDER BY created_at DESC
     LIMIT 8'
);
$actStmt->execute();
$activity = $actStmt->fetchAll();

ok([
    'counts'   => $counts,
    'total'    => $total,
    'pct'      => $pct,
    'groups'   => $groups,
    'activity' => $activity,
]);
