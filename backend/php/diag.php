<?php
require_once __DIR__ . '/init.php';

$response = [
    'ok' => true,
    'db' => null,
    'tables' => []
];

try {
    if (!isset($pdo)) {
        $response['ok'] = false;
        $response['db'] = 'pdo_missing';
        echo json_encode($response);
        exit;
    }

    $response['db'] = 'connected';

    $tablesToCheck = ['users','sessions','uploads','summaries','flashcards','quizzes'];
    foreach ($tablesToCheck as $t) {
        $stmt = $pdo->query("SHOW TABLES LIKE '$t'");
        $has = (bool)$stmt->fetch();
        $response['tables'][$t] = $has ? 'present' : 'missing';
    }

    echo json_encode($response);
} catch (Exception $e) {
    error_log('Diag error: ' . $e->getMessage());
    $response['ok'] = false;
    $response['db'] = 'error';
    $response['error'] = $e->getMessage();
    echo json_encode($response);
}

exit;
?>