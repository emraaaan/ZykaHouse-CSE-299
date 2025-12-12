<?php
require_once __DIR__.'/../util.php'; require_once __DIR__.'/../db.php'; cors(); $pdo=db();
if($_SERVER['REQUEST_METHOD']==='GET'){ $uid=(int)($_GET['user_id']??0); if(!$uid) json_response(['error'=>'Missing user_id'],400);
  $st=$pdo->prepare("SELECT f.item_id as menu_item_id,m.name,m.price,m.image_url FROM favorites f JOIN menu_items m ON m.item_id=f.item_id WHERE f.user_id=?"); $st->execute([$uid]);
  json_response(['favorites'=>$st->fetchAll()]); }
if($_SERVER['REQUEST_METHOD']==='POST'){ $in=json_decode(file_get_contents('php://input'),true)??[]; $uid=(int)($in['user_id']??0); $mid=(int)($in['menu_item_id']??0);
  if(!$uid||!$mid) json_response(['error'=>'Invalid payload'],400); $pdo->prepare("INSERT IGNORE INTO favorites(user_id,item_id) VALUES(?,?)")->execute([$uid,$mid]); json_response(['ok'=>true]); }
if($_SERVER['REQUEST_METHOD']==='DELETE'){ $in=json_decode(file_get_contents('php://input'),true)??[]; $uid=(int)($in['user_id']??0); $mid=(int)($in['menu_item_id']??0);
  if(!$uid||!$mid) json_response(['error'=>'Invalid payload'],400); $pdo->prepare("DELETE FROM favorites WHERE user_id=? AND item_id=?")->execute([$uid,$mid]); json_response(['ok'=>true]); }
json_response(['error'=>'Method not allowed'],405);
