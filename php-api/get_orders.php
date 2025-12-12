<?php
header('Content-Type: application/json');
header("Access-Control-Allow-Origin: *");

require_once __DIR__ . '/config.php';

try {
    $pdo = new PDO(
        "mysql:host=".DB_HOST.";dbname=".DB_NAME.";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
} catch (Exception $e) {
    echo json_encode(["success" => false, "error" => "Database connection error"]);
    exit;
}

$user_id = $_GET["user_id"] ?? null;

if (!$user_id) {
    echo json_encode(["success" => false, "error" => "Missing user_id"]);
    exit;
}

$stmt = $pdo->prepare("SELECT id, items_json, total_amount, status, created_at 
                       FROM orders 
                       WHERE user_id = ? 
                       ORDER BY created_at DESC");
$stmt->execute([$user_id]);

$orders = $stmt->fetchAll(PDO::FETCH_ASSOC);

// convert items_json → array
foreach ($orders as &$o) {
    $o["items"] = json_decode($o["items_json"], true);
    unset($o["items_json"]);
}

echo json_encode([
    "success" => true,
    "orders" => $orders
]);
