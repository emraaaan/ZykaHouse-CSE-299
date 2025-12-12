<?php
require_once __DIR__.'/../util.php';
require_once __DIR__.'/../db.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'GET') json_response(['error'=>'Method not allowed'],405);

$pdo = db();
$daily = $pdo->query("
  SELECT DATE(placed_at) AS d,
         COUNT(*) AS orders
  FROM Orders
  WHERE placed_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
    AND order_status='Delivered'
  GROUP BY DATE(placed_at)
  ORDER BY d
")->fetchAll();

$today = $pdo->query("
  SELECT COUNT(*) AS completed_today
  FROM Orders
  WHERE DATE(placed_at)=CURDATE() AND order_status='Delivered'
")->fetch();

json_response(['daily'=>$daily, 'kpis'=>$today]);
