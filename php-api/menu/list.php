<?php
require_once __DIR__ . '/../util.php'; require_once __DIR__ . '/../db.php'; cors();
if($_SERVER['REQUEST_METHOD']!=='GET') json_response(['error'=>'Method not allowed'],405);
$pdo=db(); $q=trim($_GET['q']??''); $cat=trim($_GET['category']??'');
$sql="SELECT item_id, name, description, price, category, image_url, is_available FROM Menu_Items WHERE is_available=1";
$p=[]; if($q!==''){ $sql.=" AND name LIKE ?"; $p[]="%$q%"; } if($cat!=='' && $cat!=='All'){ $sql.=" AND category=?"; $p[]=$cat; }
$sql.=" ORDER BY item_id DESC"; $st=$pdo->prepare($sql); $st->execute($p); json_response(['menu'=>$st->fetchAll()]);
