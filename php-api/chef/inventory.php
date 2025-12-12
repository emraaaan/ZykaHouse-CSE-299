<?php
require_once __DIR__.'/../util.php';
require_once __DIR__.'/../db.php';
cors();
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $rows = $pdo->query("
    SELECT item_id, name AS ingredient,
           available_quantity AS stock,
           5 AS low_threshold,
           CASE WHEN available_quantity <= 5 THEN 1 ELSE 0 END AS low
    FROM Menu_Items
    ORDER BY name
  ")->fetchAll();
  json_response(['inventory'=>$rows]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $in = json_decode(file_get_contents('php://input'), true) ?? [];
  $id = (int)($in['item_id'] ?? 0);
  $delta = (int)($in['delta'] ?? 0);
  if (!$id || $delta === 0) json_response(['error'=>'Invalid payload'],400);

  $stmt = $pdo->prepare("UPDATE Menu_Items SET available_quantity = GREATEST(0, available_quantity + ?) WHERE item_id=?");
  $stmt->execute([$delta,$id]);
  json_response(['ok'=>true]);
}

json_response(['error'=>'Method not allowed'],405);
