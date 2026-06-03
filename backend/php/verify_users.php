<?php
$host = 'localhost';
$dbname = 'studycraft';
$user = 'root';
$pass = '';

try {
    $pdo = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=utf8mb4",
        $user,
        $pass,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
    
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
    $count = $stmt->fetch()['count'];
    
    $stmt = $pdo->query("SELECT id, name, email, role FROM users ORDER BY id DESC LIMIT 5");
    $users = $stmt->fetchAll();
    
    echo "<h2>✅ Database Connection OK</h2>";
    echo "<p><strong>Total Users:</strong> " . $count . "</p>";
    echo "<h3>Recent Users:</h3>";
    echo "<pre>";
    foreach ($users as $u) {
        echo "ID: {$u['id']}, Name: {$u['name']}, Email: {$u['email']}, Role: {$u['role']}\n";
    }
    echo "</pre>";
    
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage();
}
?>
