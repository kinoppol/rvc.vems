<?php
// คัดลอกไฟล์นี้เป็น config.php แล้วแก้ไขค่าให้ตรงกับเซิร์ฟเวอร์ของคุณ

// ── Database ──────────────────────────────────────────────────
define('DB_HOST',    'localhost');
define('DB_NAME',    'rvc_vems');
define('DB_USER',    'root');
define('DB_PASS',    '');           // ← เปลี่ยนรหัสผ่าน MySQL
define('DB_CHARSET', 'utf8mb4');

// ── File uploads ──────────────────────────────────────────────
define('UPLOAD_DIR',  __DIR__ . '/uploads/');
define('MAX_UPLOAD',  10 * 1024 * 1024); // 10 MB

// ── App ───────────────────────────────────────────────────────
define('APP_NAME', 'VEMS — วิทยาลัยอาชีวศึกษาร้อยเอ็ด');
define('SESSION_NAME', 'vems_session');
