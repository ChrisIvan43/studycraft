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

$input = json_decode(file_get_contents('php://input'), true) ?: [];
$uploadId = isset($input['upload_id']) ? (int)$input['upload_id'] : 0;
if (!$uploadId) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'upload_id required']);
    exit;
}

try {
    $stmt = $pdo->prepare('SELECT * FROM uploads WHERE id = ? AND user_id = ?');
    $stmt->execute([$uploadId, $user['id']]);
    $row = $stmt->fetch();
    if (!$row) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Upload not found']);
        exit;
    }

    $filePath = __DIR__ . '/../uploads/' . $row['filename'];
    if (!is_file($filePath)) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'File not found on server']);
        exit;
    }

    $ext = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
    $text = '';

    if (in_array($ext, ['txt','md','html','htm'], true)) {
        $text = file_get_contents($filePath);
        if ($ext === 'html' || $ext === 'htm') {
            $text = strip_tags($text);
        }
    } else {
        // For unsupported binary formats provide a helpful message
        $pdo->prepare('UPDATE uploads SET status = ? WHERE id = ?')->execute(['failed', $uploadId]);
        echo json_encode(['success' => false, 'message' => 'Unsupported file type for auto-extraction. Please convert to TXT/MD/HTML or paste text.']);
        exit;
    }

    // Trim and limit size
    $text = trim($text);
    if (strlen($text) > 200000) {
        $text = substr($text, 0, 200000);
    }

    // mark processed and store a small metadata
    $meta = json_encode(['extracted_preview' => substr($text, 0, 1000)]);
    $pdo->prepare('UPDATE uploads SET status = ?, metadata = ? WHERE id = ?')->execute(['processed', $meta, $uploadId]);

    echo json_encode(['success' => true, 'upload_id' => $uploadId, 'text' => $text]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error']);
}

?>
