<?php
require_once __DIR__.'/../util.php';
require_once __DIR__.'/../db.php';
cors();
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $in = json_decode(file_get_contents('php://input'), true) ?? [];
  $uid = (int)($in['user_id'] ?? 0);
  $item = (int)($in['item_id'] ?? 0);   // <-- change: item_id (not menu_item_id)
  $rating = (int)($in['rating'] ?? 0);
  $comment = trim($in['comment'] ?? '');

  if(!$uid || !$item || $rating<1 || $rating>5) json_response(['error'=>'Invalid payload'],400);

  // get chef_id from Menu_Items
  $chefId = null;
  $g = $pdo->prepare("SELECT chef_id FROM Menu_Items WHERE item_id=?");
  $g->execute([$item]);
  $row = $g->fetch();
  if ($row) $chefId = (int)$row['chef_id'];

  $ins = $pdo->prepare("INSERT INTO Reviews (user_id, chef_id, item_id, rating, comment, created_at)
                        VALUES (?,?,?,?,?, NOW())");
  $ins->execute([$uid,$chefId,$item,$rating,$comment]);

  json_response(['ok'=>true]);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $item = (int)($_GET['item_id'] ?? 0);
  $limit = max(1, min(100, (int)($_GET['limit'] ?? 20)));
  if(!$item) json_response(['error'=>'Missing item_id'],400);

  $stmt = $pdo->prepare("SELECT r.review_id, r.user_id, u.name AS user_name,
                                r.rating, r.comment, r.created_at
                         FROM Reviews r
                         JOIN Users u ON u.user_id=r.user_id
                         WHERE r.item_id=?
                         ORDER BY r.created_at DESC
                         LIMIT $limit");
  $stmt->execute([$item]);
  $reviews = $stmt->fetchAll();

  $sum = $pdo->prepare("SELECT ROUND(AVG(rating),2) AS avg_rating, COUNT(*) AS total FROM Reviews WHERE item_id=?");
  $sum->execute([$item]);
  $summary = $sum->fetch();

  json_response(['reviews'=>$reviews,'summary'=>['avg_rating'=>$summary['avg_rating']??0,'total'=>(int)($summary['total']??0)]]);
}

json_response(['error'=>'Method not allowed'],405);
