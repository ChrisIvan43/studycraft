<?php
header("Location: frontend/userframeset.php");
require_once __DIR__ . '/../backend/php/auth.php';
requireLogin(false);
?>
<!doctype html>
<html lang="en">
  <head>
   
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>StudyCraft</title>
    <style>
      html,body{height:100%;margin:0}
      .layout{display:flex;height:100vh;overflow:hidden}
      .sidebar{width:260px;border-right:1px solid #e6e6e6}
      .main{flex:1}
      iframe{border:0;width:100%;height:100%}
    </style>
  </head>
  <body>
    <div class="layout">
      <aside class="sidebar"><iframe src="assets/sidebarfeatures/sidebar.html" name="navFrame" id="navFrame" title="Navigation"></iframe></aside>
      <main class="main"><iframe src="assets/dashboards/userdashboard.html" name="mainFrame" id="mainFrame" title="Main"></iframe></main>
    </div>
    <script src="assets/js/frameset.js"></script>
  </body>
</html>
