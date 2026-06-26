<?php
require_once '_bootstrap.php';
$user = Auth::require();

if (method() !== 'POST') err('Method not allowed', 405);

$itemId = $_POST['item_id'] ?? '';
$round  = (int) ($_POST['round'] ?? 1);
$year   = preg_replace('/\D/', '', $_POST['year'] ?? '2569');

if (!$itemId) err('item_id required');
if (!isset($_FILES['file'])) err('No file uploaded');

$file    = $_FILES['file'];
$maxSize = defined('MAX_UPLOAD') ? MAX_UPLOAD : 10 * 1024 * 1024;

if ($file['error'] !== UPLOAD_ERR_OK) err('Upload error: ' . $file['error']);
if ($file['size'] > $maxSize) err('ไฟล์ขนาดเกิน ' . ($maxSize / 1024 / 1024) . ' MB');

$allowed = ['pdf','doc','docx','xls','xlsx','ppt','pptx','jpg','jpeg','png','gif','zip'];
$ext     = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
if (!in_array($ext, $allowed)) err('ไม่รองรับไฟล์ประเภท .' . $ext);

$uploadDir = defined('UPLOAD_DIR') ? UPLOAD_DIR : dirname(__DIR__) . '/uploads/';
if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);

$stored = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
if (!move_uploaded_file($file['tmp_name'], $uploadDir . $stored)) {
    err('บันทึกไฟล์ไม่สำเร็จ');
}

$db   = Database::get();

// Ensure submission row exists
$db->prepare(
    'INSERT IGNORE INTO submissions (item_id, round, fiscal_year, status)
     VALUES (?, ?, ?, \'pending\')'
)->execute([$itemId, $round, $year]);

$subStmt = $db->prepare(
    'SELECT id FROM submissions WHERE item_id = ? AND round = ? AND fiscal_year = ?'
);
$subStmt->execute([$itemId, $round, $year]);
$subId = (int) $subStmt->fetchColumn();

$db->prepare(
    'INSERT INTO submission_files (submission_id, stored_name, original_name, file_size, mime_type, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?)'
)->execute([$subId, $stored, $file['name'], $file['size'], $file['type'], $user['id']]);

$fileId = (int) $db->lastInsertId();

ok([
    'id'       => $fileId,
    'name'     => $file['name'],
    'stored'   => $stored,
    'size'     => $file['size'],
]);
