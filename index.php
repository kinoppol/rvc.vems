<?php
// Redirect logged-in users straight to the app
require_once __DIR__ . '/src/Auth.php';
Auth::start();
if (Auth::user()) {
    header('Location: app.php');
    exit;
}

$base = rtrim(dirname($_SERVER['PHP_SELF']), '/');
?>
<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>เข้าสู่ระบบ — VEMS วอศ.ร้อยเอ็ด</title>
<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; font-family: 'Sarabun', sans-serif; background: #fff5f5; }
  body { display: flex; align-items: center; justify-content: center; }
  .card {
    background: #fff; border: 1px solid #fecaca; border-radius: 16px;
    padding: 40px; width: 380px; box-shadow: 0 8px 32px rgba(153,27,27,.08);
  }
  .logo { display: flex; align-items: center; gap: 12px; margin-bottom: 28px; }
  .logo-icon {
    width: 48px; height: 48px; background: #991b1b; border-radius: 12px;
    display: flex; align-items: center; justify-content: center; font-size: 24px; flex-shrink: 0;
  }
  .logo-text h1 { margin: 0; font-size: 22px; font-weight: 800; color: #991b1b; }
  .logo-text p  { margin: 3px 0 0; font-size: 12px; color: #7b1d1d; }
  .school-badge {
    background: #fff5f5; border: 1px solid #fecaca; border-radius: 8px;
    padding: 10px 14px; margin-bottom: 28px; font-size: 12px; color: #7b1d1d; text-align: center;
  }
  label { display: block; font-size: 12px; font-weight: 600; color: #5a1212; margin-bottom: 5px; }
  input[type=email], input[type=password] {
    width: 100%; background: #fff; border: 1px solid #fca5a5; border-radius: 8px;
    padding: 10px 14px; font-size: 14px; font-family: inherit; color: #5a1212;
    outline: none; transition: border-color .15s;
  }
  input:focus { border-color: #991b1b; }
  .field { margin-bottom: 18px; }
  .btn {
    width: 100%; background: #991b1b; color: #fff; border: none; border-radius: 8px;
    padding: 12px; font-size: 15px; font-weight: 700; font-family: inherit;
    cursor: pointer; transition: filter .15s, transform .1s; margin-top: 6px;
  }
  .btn:hover { filter: brightness(1.1); }
  .btn:active { transform: scale(.97); }
  .btn:disabled { opacity: .6; cursor: not-allowed; }
  .error {
    background: #fef2f2; border: 1px solid #fca5a5; border-radius: 7px;
    padding: 10px 14px; font-size: 13px; color: #b91c1c; margin-bottom: 18px; display: none;
  }
  .hint { text-align: center; font-size: 11px; color: #9ca3af; margin-top: 20px; }
</style>
</head>
<body>
<div class="card">
  <div class="logo">
    <div class="logo-icon">🎓</div>
    <div class="logo-text">
      <h1>VEMS</h1>
      <p>ระบบติดตามข้อมูลอาชีวศึกษา</p>
    </div>
  </div>
  <div class="school-badge">วิทยาลัยอาชีวศึกษาร้อยเอ็ด</div>

  <div class="error" id="errBox"></div>

  <form id="loginForm">
    <div class="field">
      <label for="email">อีเมล</label>
      <input type="email" id="email" name="email" placeholder="example@roiet.ac.th" required autocomplete="email">
    </div>
    <div class="field">
      <label for="password">รหัสผ่าน</label>
      <input type="password" id="password" name="password" placeholder="••••••••" required autocomplete="current-password">
    </div>
    <button type="submit" class="btn" id="submitBtn">🔐 เข้าสู่ระบบ</button>
  </form>

  <p class="hint">ผู้ดูแลระบบ: admin@roiet.ac.th / admin1234</p>
</div>

<script>
const API = '<?= $base ?>/api';

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn  = document.getElementById('submitBtn');
  const errBox = document.getElementById('errBox');
  errBox.style.display = 'none';
  btn.disabled = true;
  btn.textContent = 'กำลังเข้าสู่ระบบ…';

  try {
    const res  = await fetch(`${API}/auth.php?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email:    document.getElementById('email').value.trim(),
        password: document.getElementById('password').value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด');
    window.location.href = '<?= $base ?>/app.php';
  } catch (err) {
    errBox.textContent = err.message;
    errBox.style.display = 'block';
    btn.disabled = false;
    btn.textContent = '🔐 เข้าสู่ระบบ';
  }
});
</script>
</body>
</html>
