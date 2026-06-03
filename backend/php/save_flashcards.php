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

// CSRF protection
require_csrf();

$payload = json_decode(file_get_contents('php://input'), true);
$title = trim($payload['title'] ?? 'Flashcard Set');
$cards = $payload['cards'] ?? [];

if (!is_array($cards) || count($cards) === 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Flashcards are required']);
    exit;
}

try {
    $stmt = $pdo->prepare('INSERT INTO flashcards (user_id, title, cards, created_at) VALUES (?, ?, ?, NOW())');
    $stmt->execute([
        $user['id'],
        $title,
        json_encode($cards, JSON_UNESCAPED_UNICODE),
    ]);
    echo json_encode(['success' => true, 'flashcard_id' => $pdo->lastInsertId()]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error']);
}
?>