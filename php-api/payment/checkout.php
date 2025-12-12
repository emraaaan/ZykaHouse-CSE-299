<?php
// php-api/payment/checkout.php
require_once __DIR__ . '/../util.php';
require_once __DIR__ . '/../db.php';
cors();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { json_response(['error'=>'Method not allowed'],405); }

$data = json_decode(file_get_contents('php://input'), true);
$user_id  = (int)($data['user_id'] ?? 0);
$method   = strtolower(trim($data['method'] ?? ''));
$items    = $data['items'] ?? [];
$address  = trim($data['address'] ?? '');
$total    = (float)($data['total'] ?? 0);

// Map payment methods to database enum values
$methodMap = [
  'bkash' => 'OnlineWallet',
  'nagad' => 'OnlineWallet',
  'rocket' => 'OnlineWallet',
  'visa' => 'Card',
  'cod' => 'COD'
];
$dbMethod = $methodMap[$method] ?? 'COD';

$valid = ['bkash','nagad','rocket','visa','cod'];
if (!$user_id || !in_array($method,$valid) || empty($items) || $total <= 0) {
  json_response(['error'=>'Invalid input: user_id, method, items, and total required'],400);
}

$pdo = db();
$pdo->beginTransaction();

try {
  // Get user address if not provided
  if (empty($address)) {
    $userSt = $pdo->prepare("SELECT address FROM users WHERE user_id=?");
    $userSt->execute([$user_id]);
    $user = $userSt->fetch();
    $address = $user['address'] ?? 'Not specified';
  }

  // 1. Create order
  $orderSt = $pdo->prepare("
    INSERT INTO orders (user_id, total_amount, order_status, payment_method, payment_status, delivery_address, placed_at)
    VALUES (?, ?, 'Placed', ?, 'Pending', ?, NOW())
  ");
  $orderSt->execute([$user_id, $total, $dbMethod, $address]);
  $order_id = $pdo->lastInsertId();

  // 2. Create order_items table if it doesn't exist
  try {
    $tableExists = $pdo->query("SHOW TABLES LIKE 'order_items'")->fetch();
    if (!$tableExists) {
      $pdo->exec("
        CREATE TABLE order_items (
          order_item_id INT(11) NOT NULL AUTO_INCREMENT,
          order_id INT(11) NOT NULL,
          item_id INT(11) NOT NULL,
          quantity INT(11) NOT NULL DEFAULT 1,
          price DECIMAL(8,2) NOT NULL,
          PRIMARY KEY (order_item_id),
          KEY order_id (order_id),
          KEY item_id (item_id),
          CONSTRAINT order_items_ibfk_1 FOREIGN KEY (order_id) REFERENCES orders (order_id) ON DELETE CASCADE,
          CONSTRAINT order_items_ibfk_2 FOREIGN KEY (item_id) REFERENCES menu_items (item_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
      ");
    }
  } catch (Exception $e) {
    // If table creation fails due to foreign key constraints, try without them
    try {
      $tableExists = $pdo->query("SHOW TABLES LIKE 'order_items'")->fetch();
      if (!$tableExists) {
        $pdo->exec("
          CREATE TABLE order_items (
            order_item_id INT(11) NOT NULL AUTO_INCREMENT,
            order_id INT(11) NOT NULL,
            item_id INT(11) NOT NULL,
            quantity INT(11) NOT NULL DEFAULT 1,
            price DECIMAL(8,2) NOT NULL,
            PRIMARY KEY (order_item_id),
            KEY order_id (order_id),
            KEY item_id (item_id)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
        ");
      }
    } catch (Exception $e2) {
      // Table might already exist, continue
    }
  }

  // Insert order items
  $itemsInserted = 0;
  foreach ($items as $item) {
    $item_id = (int)($item['item_id'] ?? $item['menu_item_id'] ?? 0);
    $qty = (int)($item['qty'] ?? $item['quantity'] ?? 1);
    $price = (float)($item['price'] ?? 0);
    
    if ($item_id > 0 && $qty > 0) {
      try {
        $itemSt = $pdo->prepare("
          INSERT INTO order_items (order_id, item_id, quantity, price)
          VALUES (?, ?, ?, ?)
        ");
        $itemSt->execute([$order_id, $item_id, $qty, $price]);
        $itemsInserted++;
      } catch (Exception $e) {
        // Log error but continue with other items
        error_log("Failed to insert order item: " . $e->getMessage());
      }
    }
  }
  
  if ($itemsInserted === 0) {
    throw new Exception("No order items were inserted. Check item_id values.");
  }

  // 3. Create payment record
  $paymentSt = $pdo->prepare("
    INSERT INTO payments (order_id, transaction_id, status, payment_date)
    VALUES (?, ?, 'Success', NOW())
  ");
  $transaction_id = $method . '_' . time() . '_' . $order_id;
  $paymentSt->execute([$order_id, $transaction_id]);

  // Update order payment status if not COD
  if ($dbMethod !== 'COD') {
    $updateSt = $pdo->prepare("UPDATE orders SET payment_status='Paid' WHERE order_id=?");
    $updateSt->execute([$order_id]);
  }

  $pdo->commit();
  json_response([
    'success' => true,
    'order_id' => $order_id,
    'payment_id' => $pdo->lastInsertId(),
    'total' => $total
  ]);
} catch (Throwable $e) {
  $pdo->rollBack();
  json_response(['error'=>'Order creation failed','detail'=>$e->getMessage()],500);
}
