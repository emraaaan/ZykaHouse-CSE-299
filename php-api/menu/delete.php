<?php
require_once __DIR__ . '/../util.php';
require_once __DIR__ . '/../db.php';
cors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_response(['error' => 'Method not allowed'], 405);
}

$pdo = db();
$input = json_decode(file_get_contents('php://input'), true) ?? [];

$item_id = isset($input['item_id']) ? (int)$input['item_id'] : 0;

if ($item_id <= 0) {
  json_response(['error' => 'Valid item_id is required'], 400);
}

try {
  // Check if item exists
  $check = $pdo->prepare("SELECT item_id FROM Menu_Items WHERE item_id = ?");
  $check->execute([$item_id]);
  
  if (!$check->fetch()) {
    json_response(['error' => 'Menu item not found'], 404);
  }
  
  // Soft delete: Set is_available to 0 (recommended to preserve order history)
  // If you want hard delete, use: DELETE FROM Menu_Items WHERE item_id = ?
  $stmt = $pdo->prepare("UPDATE Menu_Items SET is_available = 0 WHERE item_id = ?");
  $stmt->execute([$item_id]);
  
  json_response([
    'ok' => true,
    'message' => 'Menu item deleted successfully'
  ]);
} catch (PDOException $e) {
  json_response(['error' => 'Database error: ' . $e->getMessage()], 500);
}





