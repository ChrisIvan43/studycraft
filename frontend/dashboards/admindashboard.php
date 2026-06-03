<?php
require_once __DIR__ . '/../../backend/php/auth.php';
requireAdmin(false);
// Serve the existing static dashboard HTML for backward compatibility
readfile(__DIR__ . '/admindashboard.html');
?>
