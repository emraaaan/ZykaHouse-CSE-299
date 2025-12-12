<?php
// php-api/user/profile.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(200);
  exit;
}

require_once __DIR__ . '/../db.php'; // expects a PDO via db()

function send($arr, $code = 200){
  http_response_code($code);
  echo json_encode($arr);
  exit;
}

$pdo = db(); // from your db.php (PDO) :contentReference[oaicite:5]{index=5}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $user_id = intval($_GET['user_id'] ?? 0);
  if ($user_id <= 0) send(["error"=>"Missing user_id"], 400);

  $stmt = $pdo->prepare("SELECT user_id, name, email, phone, address FROM users WHERE user_id = ?");
  $stmt->execute([$user_id]);
  $row = $stmt->fetch();
  if (!$row) send(["error"=>"User not found"], 404);
  send(["profile"=>$row]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $data = json_decode(file_get_contents("php://input"), true) ?: [];
  $user_id = intval($data['user_id'] ?? 0);
  if ($user_id <= 0) send(["error"=>"Invalid user_id"], 400);

  $name    = trim($data['name']    ?? '');
  $phone   = trim($data['phone']   ?? '');
  $address = trim($data['address'] ?? '');
  $new_password = trim($data['new_password'] ?? '');

  if ($new_password !== '') {
    $hashed = password_hash($new_password, PASSWORD_DEFAULT);
    $sql = "UPDATE users SET name = ?, phone = ?, address = ?, password = ? WHERE user_id = ?";
    $stmt = $pdo->prepare($sql);
    $ok = $stmt->execute([$name, $phone, $address, $hashed, $user_id]);
  } else {
    $sql = "UPDATE users SET name = ?, phone = ?, address = ? WHERE user_id = ?";
    $stmt = $pdo->prepare($sql);
    $ok = $stmt->execute([$name, $phone, $address, $user_id]);
  }

  if ($ok) send(["success"=>true, "message"=>"Profile updated successfully"]);
  send(["error"=>"Failed to update profile"], 500);
}

send(["error"=>"Unsupported request method"], 405);
