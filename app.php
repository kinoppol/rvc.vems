<?php
require_once __DIR__ . '/src/Auth.php';
Auth::start();
if (!Auth::user()) {
    header('Location: index.php');
    exit;
}
$base = rtrim(dirname($_SERVER['PHP_SELF']), '/');
?>
<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>VEMS — วิทยาลัยอาชีวศึกษาร้อยเอ็ด</title>
<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<!-- React 18 CDN -->
<script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; font-family: 'Sarabun', sans-serif; }
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(0,0,0,.2); border-radius: 3px; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
  @keyframes fadeIn  { from { opacity:0; } to { opacity:1; } }
  .nav-item:hover { background: rgba(255,255,255,.08) !important; }
  .evms-btn { transition: filter .15s, transform .1s; cursor: pointer; }
  .evms-btn:hover { filter: brightness(1.08); }
  .evms-btn:active { transform: scale(.97); }
  #root { height: 100%; }
  .spinner {
    display: inline-block; width: 16px; height: 16px;
    border: 2px solid rgba(255,255,255,.3); border-top-color: #fff;
    border-radius: 50%; animation: spin .7s linear infinite; vertical-align: middle;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .drop-zone { transition: background .15s, border-color .15s; }
  .drop-zone.drag-over { background: rgba(153,27,27,.06) !important; border-color: #991b1b !important; }
</style>
</head>
<body>
<div id="root"></div>
<script>
const API_BASE = '<?= $base ?>/api';
const CURRENT_USER = <?= json_encode(Auth::user(), JSON_UNESCAPED_UNICODE) ?>;
</script>
<script src="<?= $base ?>/assets/app.js?v=<?= filemtime(__DIR__.'/assets/app.js') ?>"></script>
</body>
</html>
