<?php
require_once __DIR__ . '/../util.php';
require_once __DIR__ . '/../db.php';

enable_dev_errors();
cors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_response(['error' => 'Method not allowed'], 405);
}

$in = json_decode(file_get_contents('php://input'), true) ?? [];
$email = trim($in['email'] ?? '');
$pass  = (string)($in['password'] ?? '');

if ($email === '' || $pass === '') {
  json_response(['error' => 'Email and password required'], 400);
}

try {
  $pdo = db();
  $st = $pdo->prepare("SELECT user_id, name, email, password_hash, role FROM Users WHERE email=? LIMIT 1");
  $st->execute([$email]);
  $u = $st->fetch();

  if (!$u || !password_verify($pass, $u['password_hash'])) {
    json_response(['error' => 'Invalid email or password'], 401);
  }

  $payload = [
    'user_id' => (int)$u['user_id'],
    'name'    => $u['name'],
    'email'   => $u['email'],
    'role'    => $u['role']
  ];

  // attach chef_id if role==chef (optional)
  if (strtolower($u['role']) === 'chef') {
    $c = $pdo->prepare("SELECT chef_id FROM Chefs WHERE user_id=? LIMIT 1");
    $c->execute([$u['user_id']]);
    if ($row = $c->fetch()) $payload['chef_id'] = (int)$row['chef_id'];
  }

  json_response(['ok'=>true,'user'=>$payload]);
} catch(Throwable $e){
  json_response(['error'=>'Server error','detail'=>$e->getMessage()],500);
}
