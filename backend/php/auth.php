<?php
require_once __DIR__ . '/init.php';

function isLoggedIn() {
    return !empty($_SESSION['user_id']) && !empty($_SESSION['token']);
}

function isAdmin() {
    return isLoggedIn() && (($_SESSION['role'] ?? '') === 'admin');
}

function getCurrentUser() {
    if (!isLoggedIn()) return null;
    return [
        'id' => $_SESSION['user_id'],
        'name' => $_SESSION['name'] ?? '',
        'email' => $_SESSION['email'] ?? '',
        'role' => $_SESSION['role'] ?? 'student'
    ];
}

// Generic require login for API endpoints or pages
function requireLogin($asJson = true) {
    if (!isLoggedIn()) {
        if ($asJson || (isset($_SERVER['HTTP_ACCEPT']) && str_contains($_SERVER['HTTP_ACCEPT'], 'application/json'))) {
            jsonResponse(['success' => false, 'message' => 'Not authenticated'], 401);
        }
        // fallback redirect for pages
        header('Location: /frontend/loginpage.php');
        exit;
    }
}

function requireAdmin($asJson = true) {
    requireLogin($asJson);
    if (!isAdmin()) {
        if ($asJson) jsonResponse(['success' => false, 'message' => 'Forbidden'], 403);
        http_response_code(403);
        echo 'Forbidden';
        exit;
    }
}

function require_csrf() {
    $token = null;
    // Prefer header
    $hdr = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? $_SERVER['HTTP_X_XSRF_TOKEN'] ?? null;
    if ($hdr) $token = $hdr;
    // Fallback to request param
    if (!$token && isset($_REQUEST['csrf_token'])) $token = $_REQUEST['csrf_token'];
    if (!validate_csrf_token($token)) {
        jsonResponse(['success' => false, 'message' => 'Invalid CSRF token'], 403);
    }
}

function logout() {
    // Remove session row if DB used (best-effort)
    if (!empty($_SESSION['token']) && !empty($pdo)) {
        try {
            $stmt = $pdo->prepare('DELETE FROM sessions WHERE token = ?');
            $stmt->execute([$_SESSION['token']]);
        } catch (Exception $e) {
            // ignore
        }
    }

    // Clear session and cookies
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        setcookie(session_name(), '', time() - 42000, '/');
    }
    if (!headers_sent()) {
        setcookie('XSRF-TOKEN', '', time() - 42000, '/');
    }
    session_destroy();
}

?>