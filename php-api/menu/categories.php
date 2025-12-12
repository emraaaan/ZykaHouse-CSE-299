<?php
require_once __DIR__ . '/../util.php'; require_once __DIR__ . '/../db.php'; cors();
if($_SERVER['REQUEST_METHOD']!=='GET') json_response(['error'=>'Method not allowed'],405);
$r=db()->query("SELECT COALESCE(NULLIF(TRIM(category),''),'Uncategorized') category, COUNT(*) count FROM Menu_Items WHERE is_available=1 GROUP BY category ORDER BY category")->fetchAll();
json_response(['categories'=>$r]);
