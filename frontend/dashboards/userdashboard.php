<?php
require_once __DIR__ . '/../../backend/php/auth.php';
requireLogin(false);
readfile(__DIR__ . '/userdashboard.html');
?>
