<?php
require_once __DIR__ . '/../util.php';
require_once __DIR__ . '/../db.php';

enable_dev_errors();
cors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_response(['error' => 'Method not allowed'], 405);
}

$in = json_decode(file_get_contents('php://input'), true) ?? [];
$name  = trim($in['name'] ?? '');
$email = trim($in['email'] ?? '');
$pass  = (string)($in['password'] ?? '');
$role  = strtolower(trim($in['role'] ?? 'customer')); // 'customer' or 'chef'

if ($name === '' || $email === '' || strlen($pass) < 6) {
  json_response(['error'=>'Name, email, password (min 6) required'],400);
}
if (!in_array($role,['customer','chef'],true)) $role = 'customer';

try{
  $pdo = db();

  // unique email
  $ex = $pdo->prepare("SELECT 1 FROM Users WHERE email=?");
  $ex->execute([$email]);
  if ($ex->fetch()) json_response(['error'=>'Email already exists'],409);

  // create user
  $ins = $pdo->prepare("INSERT INTO Users (name,email,password_hash,role,created_at) VALUES (?,?,?,?,NOW())");
  $ins->execute([$name,$email,password_hash($pass, PASSWORD_DEFAULT),$role]);
  $userId = (int)$pdo->lastInsertId();

  // create Chefs row if role is chef (minimal required kitchen_address for schema)
  if ($role === 'chef') {
    $chef = $pdo->prepare("INSERT INTO Chefs (user_id, bio, kitchen_address, verified, hygiene_rating, joined_at)
                           VALUES (?, '', 'Dhaka', 0, 0.0, NOW())");
    $chef->execute([$userId]);
  }

  json_response(['ok'=>true,'user_id'=>$userId]);
} catch(Throwable $e){
  json_response(['error'=>'Server error','detail'=>$e->getMessage()],500);
}
