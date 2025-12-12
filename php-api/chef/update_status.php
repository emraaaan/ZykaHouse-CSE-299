<?php
require_once __DIR__.'/../util.php';
require_once __DIR__.'/../db.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['error'=>'Method not allowed'],405);

$in = json_decode(file_get_contents('php://input'), true) ?? [];
$orderId = (int)($in['order_id'] ?? 0);
$status  = trim($in['status'] ?? ''); // 'Confirmed' | 'Preparing' | 'Out for Delivery' | 'Delivered' | 'Cancelled'
$allowed = ['Confirmed','Preparing','Out for Delivery','Delivered','Cancelled'];

if (!$orderId || !in_array($status,$allowed,true)) {
  json_response(['error'=>'Invalid payload'],400);
}

$pdo = db();
$pdo->prepare("UPDATE Orders SET order_status=? WHERE order_id=?")->execute([$status,$orderId]);
json_response(['ok'=>true]);
