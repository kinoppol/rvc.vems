<?php
require_once '_bootstrap.php';
Auth::require();

$group = (int) ($_GET['group'] ?? 1);
$year  = preg_replace('/\D/', '', $_GET['year'] ?? '2569');
if (!in_array($group, [1, 2])) $group = 1;

$db = Database::get();

$stmt = $db->prepare(
    'SELECT
       i.id, i.item_group, i.item_no, i.title, i.subtitle, i.item_type,
       u.id   AS user_id,
       u.name AS assignee,
       u.dept AS dept,
       s1.status AS r1,
       s2.status AS r2
     FROM items i
     LEFT JOIN assignments a  ON a.item_id = i.id
     LEFT JOIN users u        ON u.id = a.user_id
     LEFT JOIN submissions s1 ON s1.item_id = i.id AND s1.round = 1 AND s1.fiscal_year = ?
     LEFT JOIN submissions s2 ON s2.item_id = i.id AND s2.round = 2 AND s2.fiscal_year = ?
     WHERE i.item_group = ?
     ORDER BY i.sort_order'
);
$stmt->execute([$year, $year, $group]);
$rows = $stmt->fetchAll();

$items = array_map(function ($r) {
    return [
        'id'        => $r['id'],
        'no'        => $r['item_no'],
        'title'     => $r['title'],
        'sub'       => $r['subtitle'],
        'type'      => $r['item_type'],
        'user_id'   => $r['user_id'] ? (int) $r['user_id'] : null,
        'assignee'  => $r['assignee'] ?? '—',
        'dept'      => $r['dept'] ?? '—',
        'r1'        => $r['r1'] ?? 'none',
        'r2'        => $r['r2'] ?? 'none',
    ];
}, $rows);

ok(['items' => $items]);
