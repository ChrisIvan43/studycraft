<?php
header('Content-Type: application/json');
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/db.php';

requireLogin();
$user = getCurrentUser();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

// Validate CSRF for state-changing requests
require_csrf();

$payload = json_decode(file_get_contents('php://input'), true);
$feature = trim($payload['feature'] ?? 'summary');
$content = trim($payload['content'] ?? '');
$keywords = $payload['keywords'] ?? [];
$bullets = $payload['bullets'] ?? [];

if ($content === '' || !is_array($keywords) || !is_array($bullets)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Summary content is required']);
    exit;
}

try {
    $stmt = $pdo->prepare('INSERT INTO summaries (user_id, feature, content, keywords, bullets, created_at) VALUES (?, ?, ?, ?, ?, NOW())');
    $stmt->execute([
        $user['id'],
        $feature,
        $content,
        json_encode($keywords, JSON_UNESCAPED_UNICODE),
        json_encode($bullets, JSON_UNESCAPED_UNICODE),
    ]);
    echo json_encode(['success' => true, 'summary_id' => $pdo->lastInsertId()]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error']);
}
?>