<?php
require_once __DIR__ . '/../backend/php/auth.php';

if (!isLoggedIn()) {
    header('Location: loginpage.php');
    exit;
}

$user = getCurrentUser();
$role = $user['role'] ?? 'student';
$initial = 'assets/dashboards/userdashboard.php';
if ($role === 'teacher') {
    $initial = 'assets/dashboards/teacherdashboard.php';
} elseif ($role === 'admin') {
    $initial = 'assets/dashboards/admindashboard.php';
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>StudyCraft — App</title>
  <link rel="stylesheet" href="assets/css/AdminDashboard.css">
  <link rel="stylesheet" href="assets/css/themeToggle.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
  <style>
    :root { font-family: 'DM Sans', sans-serif; }
    body { margin: 0; min-height: 100vh; background: #0f172a; color: #e5e7eb; }
    .app-shell { display: grid; grid-template-columns: 280px 1fr; min-height: 100vh; }
    .app-sidebar { background: #111827; border-right: 1px solid rgba(255,255,255,.08); display: flex; flex-direction: column; }
    .app-sidebar .sidebar-top { padding: 24px; display: flex; align-items: center; gap: 12px; }
    .app-sidebar .logo-text { font-size: 1.05rem; font-weight: 700; letter-spacing: .08em; }
    .app-sidebar .nav { flex: 1; overflow-y: auto; padding: 0 0 24px; }
    .app-sidebar .nav-item { display: flex; align-items: center; gap: 12px; padding: 14px 22px; color: #cbd5e1; text-decoration: none; transition: background .2s, color .2s; }
    .app-sidebar .nav-item:hover, .app-sidebar .nav-item.active { background: rgba(79,124,255,.12); color: #fff; }
    .app-sidebar .nav-item i { width: 18px; text-align: center; }
    .app-sidebar .sidebar-bottom { padding: 18px 22px 24px; border-top: 1px solid rgba(255,255,255,.08); }
    .app-sidebar .sidebar-bottom .nav-item { margin-bottom: 8px; }
    .app-workspace { display: flex; flex-direction: column; }
    .app-header { padding: 24px; display: flex; justify-content: space-between; align-items: center; gap: 16px; border-bottom: 1px solid rgba(255,255,255,.08); background: rgba(15,23,42,.92); position: sticky; top: 0; z-index: 10; }
    .app-header h1 { margin: 0; font-size: 1.5rem; color: #f8fafc; }
    .app-header .user-meta { color: #94a3b8; }
    .app-header button { border: none; border-radius: 999px; padding: 12px 18px; background: #2563eb; color: white; cursor: pointer; font-weight: 600; }
    #mainFrame { width: 100%; flex: 1; border: none; min-height: calc(100vh - 88px); background: #020617; }
    @media (max-width: 960px) {
      .app-shell { grid-template-columns: 1fr; }
      .app-sidebar { height: auto; }
      #mainFrame { min-height: calc(100vh - 164px); }
    }
  </style>
</head>
<body>
<div class="app-shell">
  <aside class="app-sidebar" id="sidebar">
    <div class="sidebar-top">
      <i class="fa-solid fa-layer-group" style="font-size:1.45rem;color:#4f7cff;"></i>
      <span class="logo-text">StudyCraft</span>
    </div>

    <nav class="nav">
      <a class="nav-item active" href="#" data-src="<?php echo $initial; ?>">
        <i class="fa-solid fa-house"></i>
        <span>Dashboard</span>
      </a>
      <a class="nav-item" href="#" data-src="assets/sidebarfeatures/flashcard.php">
        <i class="fa-solid fa-layer-group"></i>
        <span>Flashcards</span>
      </a>
      <a class="nav-item" href="#" data-src="assets/sidebarfeatures/Quizgenerator.php">
        <i class="fa-solid fa-wand-magic-sparkles"></i>
        <span>Quiz Generator</span>
      </a>
      <a class="nav-item" href="#" data-src="assets/sidebarfeatures/Summarize.php">
        <i class="fa-solid fa-file-lines"></i>
        <span>Summarize</span>
      </a>
      <a class="nav-item" href="#" data-src="assets/VC/video_room.php">
        <i class="fa-solid fa-video"></i>
        <span>Video Room</span>
      </a>
      <?php if ($role === 'teacher' || $role === 'admin'): ?>
      <a class="nav-item" href="#" data-src="assets/dashboards/teacherdashboard.php">
        <i class="fa-solid fa-chalkboard-user"></i>
        <span>Teacher Home</span>
      </a>
      <?php endif; ?>
      <?php if ($role === 'admin'): ?>
      <a class="nav-item" href="#" data-src="assets/dashboards/admindashboard.php">
        <i class="fa-solid fa-shield-halved"></i>
        <span>Admin Home</span>
      </a>
      <a class="nav-item" href="#" data-src="assets/sidebarfeatures/users.php">
        <i class="fa-solid fa-users"></i>
        <span>Users</span>
      </a>
      <a class="nav-item" href="#" data-src="assets/sidebarfeatures/logs.php">
        <i class="fa-solid fa-terminal"></i>
        <span>Logs</span>
      </a>
      <?php endif; ?>
    </nav>

    <div class="sidebar-bottom">
      <div class="theme-toggle-wrapper" style="margin-bottom: 12px;">
        <label class="theme-toggle-label" for="themeToggle">Dark Mode</label>
        <div class="theme-icons">
          <i class="fa-solid fa-moon"></i>
          <input type="checkbox" id="themeToggle" class="theme-toggle" data-theme-toggle>
          <i class="fa-solid fa-sun"></i>
        </div>
      </div>
      <button type="button" class="nav-item" id="logoutBtn" style="width:100%;justify-content:flex-start;">
        <i class="fa-solid fa-right-from-bracket"></i>
        <span>Logout</span>
      </button>
      <div style="margin-top:18px; padding:0 22px; color:#94a3b8; font-size:.92rem;">Signed in as <strong><?php echo htmlspecialchars($user['name']); ?></strong></div>
    </div>
  </aside>

  <section class="app-workspace">
    <header class="app-header">
      <div>
        <h1>StudyCraft</h1>
        <div class="user-meta">Logged in as <?php echo htmlspecialchars($user['role']); ?> · <?php echo htmlspecialchars($user['email']); ?></div>
      </div>
      <button id="logoutAction">Sign Out</button>
    </header>

    <iframe id="mainFrame" name="mainFrame" src="<?php echo htmlspecialchars($initial); ?>" sandbox="allow-same-origin allow-scripts allow-forms"></iframe>
  </section>
</div>

<script>
  window.appRole = <?php echo json_encode($role); ?>;
  window.appUser = <?php echo json_encode($user); ?>;
</script>
<script src="assets/js/app.js"></script>
</body>
</html>
