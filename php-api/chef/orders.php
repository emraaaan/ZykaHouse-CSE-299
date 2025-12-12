<?php
require_once __DIR__.'/../util.php';
require_once __DIR__.'/../db.php';
cors();
if($_SERVER['REQUEST_METHOD']!=='GET') json_response(['error'=>'Method not allowed'],405);

$pdo = db();
$st = $pdo->query("
  SELECT o.order_id,
         o.order_status,
         o.placed_at,
         o.total_amount,
         u.name AS customer_name,
         GROUP_CONCAT(CONCAT(m.name,' x',oi.quantity) SEPARATOR ' • ') AS items
  FROM orders o
  JOIN users u ON u.user_id = o.user_id
  JOIN order_items oi ON oi.order_id=o.order_id
  JOIN menu_items m   ON m.item_id=oi.item_id
  GROUP BY o.order_id
  ORDER BY o.placed_at DESC
  LIMIT 50
");
json_response(['orders'=>$st->fetchAll()]);
