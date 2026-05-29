<?php
header('Content-Type: application/json');
require_once 'db.php';
require_once 'auth.php';

if (!isLoggedIn()) {
    http_response_code(401);
    echo json_encode(['valid' => false, 'message' => 'Not logged in']);
    exit;
}

try {
    // Check session in database
    $stmt = $pdo->prepare("
        SELECT id FROM sessions 
        WHERE user_id = ? AND token = ? AND expires_at > NOW()
    ");
    $stmt->execute([$_SESSION['user_id'], $_SESSION['token']]);
    
    if ($stmt->fetch()) {
        // Update last activity
        $updateStmt = $pdo->prepare("UPDATE sessions SET last_activity = NOW() WHERE token = ?");
        $updateStmt->execute([$_SESSION['token']]);
        
        http_response_code(200);
        echo json_encode(['valid' => true, 'user' => getCurrentUser()]);
    } else {
        http_response_code(401);
        echo json_encode(['valid' => false, 'message' => 'Session expired']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['valid' => false, 'message' => 'Error']);
}
?>