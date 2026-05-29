<?php
header('Content-Type: application/json');
require_once 'db.php';
require_once 'auth.php';

if (isLoggedIn()) {
    try {
        $stmt = $pdo->prepare("DELETE FROM sessions WHERE token = ?");
        $stmt->execute([$_SESSION['token']]);
    } catch (Exception $e) {
        error_log("Logout error: " . $e->getMessage());
    }
}

logout();

http_response_code(200);
echo json_encode(['success' => true, 'message' => 'Logged out']);
?>