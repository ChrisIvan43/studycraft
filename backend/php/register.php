<?php
require_once __DIR__ . '/init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Invalid request'], 400);
}

// CSRF check
$csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? $_POST['csrf_token'] ?? '';
if (!validate_csrf_token($csrf)) {
    jsonResponse(['success' => false, 'message' => 'Invalid CSRF token'], 403);
}

$name = isset($_POST['fullname']) ? trim($_POST['fullname']) : '';
$email = isset($_POST['email']) ? trim($_POST['email']) : '';
$phone = isset($_POST['phone']) ? trim($_POST['phone']) : '';
$role = isset($_POST['role']) ? trim($_POST['role']) : 'student';
$password = isset($_POST['password']) ? trim($_POST['password']) : '';
$confirmPass = isset($_POST['confirm_password']) ? trim($_POST['confirm_password']) : '';

// Validation
if (empty($name) || empty($email) || empty($phone) || empty($password)) {
    jsonResponse(['success' => false, 'message' => 'All fields are required'], 400);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(['success' => false, 'message' => 'Invalid email format'], 400);
}

if (strlen($name) < 2) {
    jsonResponse(['success' => false, 'message' => 'Name must be at least 2 characters'], 400);
}

if (!preg_match('/^\d{11}$/', $phone)) {
    jsonResponse(['success' => false, 'message' => 'Phone must be 11 digits'], 400);
}

if (strlen($password) < 6) {
    jsonResponse(['success' => false, 'message' => 'Password must be at least 6 characters'], 400);
}

if (!in_array($role, ['student', 'teacher'], true)) {
    $role = 'student';
}

if ($password !== $confirmPass) {
    jsonResponse(['success' => false, 'message' => 'Passwords do not match'], 400);
}

try {
    // Ensure PDO is available
    if (!isset($pdo)) {
        error_log('Register: $pdo not available');
        jsonResponse(['success' => false, 'message' => 'Server database unavailable'], 500);
    }

    // Ensure users table exists; create minimal users table if missing
    $tbl = $pdo->query("SHOW TABLES LIKE 'users'")->fetch();
    if (!$tbl) {
        $createUsers = "CREATE TABLE IF NOT EXISTS users (
          id INT PRIMARY KEY AUTO_INCREMENT,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          phone VARCHAR(11),
          password VARCHAR(255) NOT NULL,
          role ENUM('student','teacher','admin') DEFAULT 'student',
          is_active TINYINT DEFAULT 1,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          last_login TIMESTAMP NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
        try {
            $pdo->exec($createUsers);
        } catch (Exception $e) {
            error_log('Failed to create users table: ' . $e->getMessage());
            jsonResponse(['success' => false, 'message' => 'Server error preparing database'], 500);
        }
    }
    // Check if email already exists
    $checkStmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $checkStmt->execute([$email]);
    if ($checkStmt->fetch()) {
        jsonResponse(['success' => false, 'message' => 'Email already registered'], 409);
    }

    // Hash password
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);

    // Insert new user
    $insertStmt = $pdo->prepare("
        INSERT INTO users (name, email, phone, password, role, is_active, created_at) 
        VALUES (?, ?, ?, ?, ?, 1, NOW())
    ");
    $insertStmt->execute([$name, $email, $phone, $hashedPassword, $role]);

    jsonResponse([
        'success' => true,
        'message' => 'Account created successfully',
        'redirect' => 'login'
    ], 201);

} catch (Exception $e) {
    error_log('Register error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Server error. Please try again later.'], 500);
}

exit;
?>