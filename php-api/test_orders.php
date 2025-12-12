<?php
// Quick test script to check orders
require_once __DIR__.'/db.php';
header('Content-Type: application/json');

$pdo = db();

// Check if tables exist
$tables = ['orders', 'order_items', 'menu_items', 'users'];
$result = ['tables' => [], 'orders' => [], 'order_items' => []];

foreach ($tables as $table) {
  $check = $pdo->query("SHOW TABLES LIKE '$table'")->fetch();
  $result['tables'][$table] = $check ? 'exists' : 'missing';
}

// Get all orders
try {
  $orders = $pdo->query("SELECT * FROM orders ORDER BY placed_at DESC LIMIT 10")->fetchAll();
  $result['orders'] = $orders;
} catch (Exception $e) {
  $result['orders_error'] = $e->getMessage();
}

// Get all order_items
try {
  $items = $pdo->query("SELECT * FROM order_items ORDER BY order_item_id DESC LIMIT 20")->fetchAll();
  $result['order_items'] = $items;
} catch (Exception $e) {
  $result['order_items_error'] = $e->getMessage();
}

echo json_encode($result, JSON_PRETTY_PRINT);

