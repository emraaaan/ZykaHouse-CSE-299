<?php
require_once __DIR__.'/../util.php';
require_once __DIR__.'/../db.php';
cors();
if($_SERVER['REQUEST_METHOD']!=='GET') json_response(['error'=>'Method not allowed'],405);

$uid = (int)($_GET['user_id'] ?? 0);
if(!$uid) json_response(['error'=>'Missing user_id'],400);

$pdo = db();

try {
  // Check if order_items table exists, if not return empty array
  $tableCheck = $pdo->query("SHOW TABLES LIKE 'order_items'")->fetch();
  if (!$tableCheck) {
    json_response(['orders'=>[]]);
  }

  $st = $pdo->prepare("
    SELECT o.order_id,
           o.order_status,
           o.placed_at,
           o.total_amount,
           GROUP_CONCAT(CONCAT(m.name,' x',oi.quantity) SEPARATOR ' • ') AS items
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id=o.order_id
    LEFT JOIN menu_items m   ON m.item_id=oi.item_id
    WHERE o.user_id=? AND o.order_status NOT IN ('Delivered','Cancelled')
    GROUP BY o.order_id, o.order_status, o.placed_at, o.total_amount
    ORDER BY o.placed_at DESC
    LIMIT 20
  ");
  $st->execute([$uid]);
  $orders = $st->fetchAll();
  
  // If no items found, still return orders with empty items
  foreach ($orders as &$order) {
    if (empty($order['items'])) {
      $order['items'] = 'No items found';
    }
  }
  
  json_response(['orders'=>$orders]);
} catch (Exception $e) {
  json_response(['error'=>'Database error','detail'=>$e->getMessage()],500);
}
