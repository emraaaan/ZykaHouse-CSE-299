<?php
require_once __DIR__ . '/../util.php';
require_once __DIR__ . '/../db.php';
cors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_response(['error' => 'Method not allowed'], 405);
}

$pdo = db();
$input = json_decode(file_get_contents('php://input'), true) ?? [];

// Validate required fields
$name = trim($input['name'] ?? '');
$price = isset($input['price']) ? (int)$input['price'] : 0;
$category = trim($input['category'] ?? 'Dish');
$description = trim($input['description'] ?? '');
$image_url = trim($input['image_url'] ?? '');

if (empty($name) || $price <= 0) {
  json_response(['error' => 'Name and valid price are required'], 400);
}

try {
  $stmt = $pdo->prepare("
    INSERT INTO Menu_Items (name, price, category, description, image_url, is_available, available_quantity)
    VALUES (?, ?, ?, ?, ?, 1, 0)
  ");
  
  $stmt->execute([$name, $price, $category, $description, $image_url]);
  
  $item_id = $pdo->lastInsertId();
  
  json_response([
    'ok' => true,
    'item_id' => $item_id,
    'message' => 'Menu item added successfully'
  ]);
} catch (PDOException $e) {
  json_response(['error' => 'Database error: ' . $e->getMessage()], 500);
}





