<?php
header('Content-Type: application/json');
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/db.php';

// Ensure user is logged in
requireLogin();
$user = getCurrentUser();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

// CSRF protection
require_csrf();

if (!isset($_FILES['file'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'No file uploaded']);
    exit;
}

$file = $_FILES['file'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Upload error code: '.$file['error']]);
    exit;
}

$uploadDir = __DIR__ . '/../uploads';
if (!is_dir($uploadDir)) {
    @mkdir($uploadDir, 0755, true);
}

$originalName = preg_replace('/[^A-Za-z0-9._-]/', '_', basename($file['name']));
$ext = pathinfo($originalName, PATHINFO_EXTENSION);
$storedName = uniqid('upl_', true) . ($ext ? ".{$ext}" : '');
$targetPath = $uploadDir . '/' . $storedName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to move uploaded file']);
    exit;
}

try {
    $stmt = $pdo->prepare("INSERT INTO uploads (user_id, filename, file_type, size_bytes, status, metadata) VALUES (?, ?, ?, ?, 'pending', ?)");
    $meta = json_encode(['original_name' => $originalName]);
    $stmt->execute([$user['id'], $storedName, $file['type'] ?? '', $file['size'], $meta]);
    $uploadId = $pdo->lastInsertId();

    echo json_encode(['success' => true, 'upload_id' => $uploadId, 'filename' => $storedName]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error']);
}

?>
