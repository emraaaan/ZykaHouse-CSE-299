<?php
// /php-api/menu.php — return all menu items as JSON for menu.html

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *'); // allow your frontend (adjust if needed)
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// Enable during setup; remove later if you want
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/db.php'; // must define function db()

try {
  $pdo = db();

  // Fetch ALL items (no filter) so everything in Menu_Items shows up
  $sql = "
    SELECT
      item_id,
      name,
      description,
      price,
      category,
      image_url,
      is_available,
      created_at
    FROM Menu_Items
    ORDER BY COALESCE(created_at, '2000-01-01') DESC, item_id DESC
  ";

  $stmt  = $pdo->query($sql);
  $rows  = $stmt->fetchAll(PDO::FETCH_ASSOC);

  // Normalize types for the frontend
  $items = array_map(function($r){
    return [
      'item_id'      => (int)$r['item_id'],
      'name'         => (string)$r['name'],
      'description'  => isset($r['description']) ? (string)$r['description'] : '',
      'price'        => (float)$r['price'],
      'category'     => isset($r['category']) ? (string)$r['category'] : '',
      'image_url'    => isset($r['image_url']) ? (string)$r['image_url'] : '',
      'is_available' => isset($r['is_available']) ? (bool)$r['is_available'] : true,
      'created_at'   => $r['created_at'] ?? null,
    ];
  }, $rows);

  echo json_encode(['ok' => true, 'data' => $items], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
