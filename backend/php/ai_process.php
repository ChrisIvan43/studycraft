<?php
ini_set('display_errors', 0);
error_reporting(E_ALL);

header('Content-Type: application/json');

require_once 'db.php';
require_once 'auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

session_start();
requireLogin();
// CSRF protection
require_csrf();

$payload = json_decode(file_get_contents('php://input'), true);
$text = isset($payload['text']) ? trim($payload['text']) : '';
$feature = isset($payload['feature']) ? trim($payload['feature']) : 'summary';
$length = isset($payload['length']) ? trim($payload['length']) : 'medium';
$save = isset($payload['save']) ? filter_var($payload['save'], FILTER_VALIDATE_BOOLEAN) : false;

if ($text === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Text content is required']);
    exit;
}

// Supported features: summary, flashcards, quiz
$feature = in_array($feature, ['summary', 'flashcards', 'quiz'], true) ? $feature : 'summary';

// Optional API keys for free transformer services.
$openRouterKey = getenv('OPENROUTER_API_KEY') ?: getenv('OPENROUTER_API');
$hfKey = getenv('HUGGING_FACE_API_KEY');

function localSummaryItems(string $text, int $limit): array {
    $words = array_filter(preg_split('/[^a-zA-Z]+/', strtolower($text)), function ($w) {
        return strlen($w) > 3;
    });

    $stopwords = [
        'the','and','for','with','from','that','this','have','will','can','such','into','which','their','there','about','after','before','while','where','who','what','when','why','how'
    ];

    $freq = [];
    foreach ($words as $w) {
        if (in_array($w, $stopwords, true)) {
            continue;
        }
        $freq[$w] = ($freq[$w] ?? 0) + 1;
    }

    arsort($freq);
    return array_slice(array_keys($freq), 0, $limit);
}

function localSummaryBullets(string $text, int $limit): array {
    $sentences = preg_split('/(?<=[.?!])\s+/', $text);
    $candidates = [];

    foreach ($sentences as $sentence) {
        $clean = trim($sentence);
        if (strlen($clean) < 40) {
            continue;
        }
        $score = str_word_count($clean) + (substr_count($clean, ',') * 2);
        $candidates[] = ['text' => preg_replace('/\s+/', ' ', $clean), 'score' => $score];
    }

    usort($candidates, fn($a, $b) => $b['score'] <=> $a['score']);
    return array_column(array_slice($candidates, 0, $limit), 'text');
}

function buildOpenRouterPrompt(string $text, string $length, string $feature): string {
    $sizeMap = ['short' => 5, 'medium' => 10, 'long' => 15];
    $count = $sizeMap[$length] ?? 10;

    if ($feature === 'summary') {
        return "You are an education assistant. Analyze the following material and return a JSON object with two keys: keywords (array of up to {$count} important terms) and bullets (array of up to {$count} concise key points).\n\nContent: {$text}";
    }

    if ($feature === 'quiz') {
        return "You are an education assistant. Create {$count} study questions from the text below. Include multiple choice, true/false, or fill-in-the-blank. Return a JSON object with questions array.\n\nContent: {$text}";
    }

    if ($feature === 'flashcards') {
        return "You are an education assistant. Generate up to {$count} flashcards from the content below. Return a JSON object with cards array, each card containing question and answer.\n\nContent: {$text}";
    }

    return "Analyze the content and return a simple educational summary.";
}

$limitMap = ['short' => 5, 'medium' => 10, 'long' => 15];
$limit = $limitMap[$length] ?? 10;

$output = [
    'success' => true,
    'feature' => $feature,
    'keywords' => [],
    'bullets' => [],
    'cards' => [],
    'questions' => [],
];

if ($openRouterKey || $hfKey) {
    $prompt = buildOpenRouterPrompt($text, $length, $feature);
    $apiUrl = $openRouterKey ? 'https://api.openrouter.ai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions';
    $apiKey = $openRouterKey ?: $hfKey;
    $model = $openRouterKey ? 'gpt-3.5-mini' : 'gpt-4o-mini';

    $body = json_encode([
        'model' => $model,
        'messages' => [
            ['role' => 'system', 'content' => 'You are a helpful study assistant.'],
            ['role' => 'user', 'content' => $prompt],
        ],
        'temperature' => 0.7,
        'max_tokens' => 700,
    ]);

    $ch = curl_init($apiUrl);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $apiKey,
    ]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    curl_setopt($ch, CURLOPT_TIMEOUT, 25);
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    if ($response && $httpCode >= 200 && $httpCode < 300) {
        $result = json_decode($response, true);
        $raw = $result['choices'][0]['message']['content'] ?? $result['choices'][0]['text'] ?? '';

        if ($raw) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $output = array_merge($output, array_intersect_key($decoded, $output));
            } else {
                $output['notes'] = trim($raw);
            }
        }
    } else {
        $output['warning'] = 'External AI call failed. Falling back to local analysis.';
    }
}

if (empty($output['keywords']) || empty($output['bullets'])) {
    $output['keywords'] = localSummaryItems($text, $limit);
    $output['bullets'] = localSummaryBullets($text, $limit);
}

if ($save && isset($_SESSION['user_id'])) {
    try {
        if ($feature === 'summary') {
            $summaryText = !empty($output['bullets'])
                ? implode("\n", array_slice($output['bullets'], 0, 30))
                : (!empty($output['keywords'])
                    ? implode(", ", array_slice($output['keywords'], 0, 30))
                    : substr($text, 0, 2000));

            $stmt = $pdo->prepare("INSERT INTO summaries (user_id, feature, content, keywords, bullets, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
            $stmt->execute([
                $_SESSION['user_id'],
                $feature,
                $summaryText,
                json_encode($output['keywords'], JSON_UNESCAPED_UNICODE),
                json_encode($output['bullets'], JSON_UNESCAPED_UNICODE),
            ]);
            $output['saved'] = true;
        } elseif ($feature === 'flashcards' && !empty($output['cards'])) {
            $stmt = $pdo->prepare("INSERT INTO flashcards (user_id, title, cards, created_at) VALUES (?, ?, ?, NOW())");
            $title = isset($payload['title']) ? substr($payload['title'], 0, 255) : 'Flashcard Set';
            $stmt->execute([
                $_SESSION['user_id'],
                $title,
                json_encode($output['cards'], JSON_UNESCAPED_UNICODE),
            ]);
            $output['saved'] = true;
            $output['flashcard_id'] = $pdo->lastInsertId();
        } elseif ($feature === 'quiz' && !empty($output['questions'])) {
            $stmt = $pdo->prepare("INSERT INTO quizzes (user_id, title, questions, created_at) VALUES (?, ?, ?, NOW())");
            $title = isset($payload['title']) ? substr($payload['title'], 0, 255) : 'AI Quiz';
            $stmt->execute([
                $_SESSION['user_id'],
                $title,
                json_encode($output['questions'], JSON_UNESCAPED_UNICODE),
            ]);
            $output['saved'] = true;
            $output['quiz_id'] = $pdo->lastInsertId();
        }
    } catch (Exception $e) {
        error_log('Save failed: ' . $e->getMessage());
    }
}

echo json_encode($output);
exit;
