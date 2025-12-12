<?php
require_once __DIR__.'/../util.php';
require_once __DIR__.'/../db.php';
cors();
if($_SERVER['REQUEST_METHOD']!=='GET') json_response(['error'=>'Method not allowed'],405);

$pdo = db();

// Get orders with detailed items
$st = $pdo->query("
  SELECT 
    o.order_id,
    o.order_status,
    o.placed_at,
    o.total_amount,
    u.name AS customer_name
  FROM orders o
  JOIN users u ON u.user_id = o.user_id
  WHERE o.order_status != 'Delivered' AND o.order_status != 'Cancelled'
  ORDER BY o.placed_at DESC
  LIMIT 50
");

$orders = $st->fetchAll();

// Get order items for each order
foreach ($orders as &$order) {
  $itemsSt = $pdo->prepare("
    SELECT 
      m.name,
      oi.quantity,
      m.price
    FROM order_items oi
    JOIN menu_items m ON m.item_id = oi.item_id
    WHERE oi.order_id = ?
  ");
  $itemsSt->execute([$order['order_id']]);
  $order['items'] = $itemsSt->fetchAll();
}

json_response(['orders' => $orders]);





