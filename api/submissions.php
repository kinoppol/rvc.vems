<?php
require_once '_bootstrap.php';
$user = Auth::require();

$m = method();

// GET — fetch single submission
if ($m === 'GET') {
    $itemId = $_GET['item_id'] ?? '';
    $round  = (int) ($_GET['round'] ?? 1);
    $year   = preg_replace('/\D/', '', $_GET['year'] ?? '2569');

    if (!$itemId) err('item_id required');

    $db   = Database::get();
    $stmt = $db->prepare(
        'SELECT s.*, GROUP_CONCAT(f.id, "|", f.original_name, "|", f.stored_name SEPARATOR ";;") AS files_raw
         FROM submissions s
         LEFT JOIN submission_files f ON f.submission_id = s.id
         WHERE s.item_id = ? AND s.round = ? AND s.fiscal_year = ?
         GROUP BY s.id'
    );
    $stmt->execute([$itemId, $round, $year]);
    $row = $stmt->fetch();

    if (!$row) {
        ok(['submission' => null]);
    }

    $row['form_data'] = $row['form_data'] ? json_decode($row['form_data'], true) : null;
    $files = [];
    if ($row['files_raw']) {
        foreach (explode(';;', $row['files_raw']) as $f) {
            [$fid, $fname, $stored] = explode('|', $f);
            $files[] = ['id' => (int)$fid, 'name' => $fname, 'stored' => $stored];
        }
    }
    unset($row['files_raw']);
    $row['files'] = $files;

    ok(['submission' => $row]);
}

// POST — save/update submission
if ($m === 'POST') {
    $b       = body();
    $itemId  = $b['item_id'] ?? '';
    $round   = (int) ($b['round'] ?? 1);
    $year    = preg_replace('/\D/', '', $b['year'] ?? '2569');
    $status  = $b['status'] ?? 'done';
    $formData = $b['form_data'] ?? null;

    if (!$itemId) err('item_id required');
    if (!in_array($round, [1, 2])) err('Invalid round');
    if (!in_array($status, ['done', 'pending', 'overdue', 'none'])) err('Invalid status');

    $db = Database::get();

    // Upsert
    $stmt = $db->prepare(
        'INSERT INTO submissions (item_id, round, fiscal_year, status, form_data, submitted_by, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE
           status       = VALUES(status),
           form_data    = VALUES(form_data),
           submitted_by = VALUES(submitted_by),
           submitted_at = NOW()'
    );
    $stmt->execute([
        $itemId, $round, $year, $status,
        $formData ? json_encode($formData, JSON_UNESCAPED_UNICODE) : null,
        $user['id'],
    ]);

    // Fetch item title for audit
    $itemRow = $db->prepare('SELECT item_no, title FROM items WHERE id = ?');
    $itemRow->execute([$itemId]);
    $item    = $itemRow->fetch();
    $title   = $item ? $item['item_no'] . ' ' . $item['title'] : $itemId;

    // Detect new vs update
    $isNew = $db->lastInsertId() > 0;
    auditLog(
        $user['id'], $user['name'],
        $isNew ? 'save' : 'edit',
        $itemId, $title, $round,
        ($isNew ? 'บันทึกข้อมูล' : 'แก้ไขข้อมูล') . " รอบ $round"
    );

    ok(['ok' => true, 'status' => $status]);
}

err('Method not allowed', 405);
