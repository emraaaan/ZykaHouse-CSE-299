<?php
header('Content-Type: application/json');
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST");

require_once __DIR__ . '/config.php';

try {
    $pdo = new PDO(
        "mysql:host=".DB_HOST.";dbname=".DB_NAME.";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database connection failed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

$user_id = $data["user_id"] ?? null;
$items = $data["items"] ?? [];
$total = $data["total"] ?? 0;
$payment = $data["payment_method"] ?? "unknown";

if (!$user_id || empty($items)) {
    echo json_encode(["success" => false, "error" => "Missing required fields"]);
    exit;
}

try {
    $stmt = $pdo->prepare("INSERT INTO orders (user_id, items_json, total_amount, payment_method, status, created_at)
                           VALUES (?, ?, ?, ?, 'pending', NOW())");
    $stmt->execute([
        $user_id,
        json_encode($items),
        $total,
        $payment
    ]);

    echo json_encode([
        "success" => true,
        "order_id" => $pdo->lastInsertId()
    ]);

} catch (Exception $e) {
    error_log("ORDER ERROR: ".$e->getMessage());
    echo json_encode(["success" => false, "error" => "Failed to create order"]);
}
