<?php
// Central bootstrap for backend PHP endpoints
// - starts secure session
// - exposes CSRF helpers and JSON response helper

ini_set('display_errors', 0);
error_reporting(E_ALL);

// Secure session cookie settings
$secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['SERVER_PORT'] ?? '') == 443;
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'domain' => '',
    'secure' => $secure,
    'httponly' => true,
    'samesite' => 'Lax'
]);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Include DB connection if available
if (file_exists(__DIR__ . '/db.php')) {
    require_once __DIR__ . '/db.php';
}

function jsonResponse($data, $status = 200) {
    if (!headers_sent()) header('Content-Type: application/json');
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function generate_csrf_token() {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    // Make token available to JS via non-HttpOnly cookie
    setcookie('XSRF-TOKEN', $_SESSION['csrf_token'], 0, '/', '', $secure, false);
    return $_SESSION['csrf_token'];
}

function validate_csrf_token($token) {
    if (empty($_SESSION['csrf_token']) || empty($token)) return false;
    return hash_equals($_SESSION['csrf_token'], $token);
}

// Compatibility wrapper used by older endpoints
function verifyCsrfToken($token) {
    return validate_csrf_token($token);
}

function getJsonPayload() {
    $body = file_get_contents('php://input');
    if (!$body) {
        return [];
    }
    $decoded = json_decode($body, true);
    return is_array($decoded) ? $decoded : [];
}

// Ensure a CSRF token exists for pages that want to render it
if (php_sapi_name() !== 'cli') {
    generate_csrf_token();
}
?>
