<?php
// ============================================================
//  baghdad/api/ledger.php — CRUD for baghdad_financial_ledger
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';

try {
    if ($action === 'save_ledger_entry' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);

        // Required fields
        if (empty($data['id']) || empty($data['date']) || empty($data['name']) || empty($data['record_type']) || !isset($data['amount'])) {
            echo json_encode(['error' => 'Missing required fields']);
            exit;
        }

        $stmt = $db->prepare("INSERT INTO `baghdad_financial_ledger`
            (id, entry_date, name, record_type, amount, currency, exchange_rate, note, invoice, total_amount, save_percentage, save_amount, payable_amount, payment_status, upfront_payment)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        
        $stmt->execute([
            $data['id'],
            $data['date'],
            $data['name'],
            $data['record_type'], // 'debt' or 'settlement'
            $data['amount'],
            $data['currency'] ?? 'USD',
            $data['exchange_rate'] ?? 1480,
            $data['note'] ?? null,
            $data['invoice'] ?? null,
            $data['total_amount'] ?? 0,
            $data['save_percentage'] ?? 0,
            $data['save_amount'] ?? 0,
            $data['payable_amount'] ?? 0,
            $data['payment_status'] ?? 'unpaid',
            $data['upfront_payment'] ?? 0
        ]);

        $stmtName = $db->prepare("INSERT IGNORE INTO baghdad_saved_names (name) VALUES (?)");
        $stmtName->execute([$data['name']]);
        
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'delete_ledger_entry') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['id'])) {
            echo json_encode(['error' => 'Invalid ID']);
            exit;
        }
        $stmt = $db->prepare("DELETE FROM `baghdad_financial_ledger` WHERE id = ?");
        $stmt->execute([$data['id']]);
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'get_ledger_data') {
        requireAuth();
        
        // Fetch all transactions
        $stmt = $db->query("SELECT * FROM `baghdad_financial_ledger` ORDER BY entry_date DESC, id DESC");
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Fetch saved names
        $stmtNames = $db->query("SELECT name FROM baghdad_saved_names");
        $names = array_column($stmtNames->fetchAll(PDO::FETCH_ASSOC), 'name');

        // Calculate balances normalize to USD
        $balances = [];
        foreach ($entries as $e) {
            $n = $e['name'];
            if (!isset($balances[$n])) {
                $balances[$n] = 0;
            }
            
            $cur = $e['currency'] ?? 'USD';
            $rate = (float)($e['exchange_rate'] ?? 1480);
            if ($rate <= 0) $rate = 1480;
            
            $amt = (float)$e['amount'];
            if ($cur === 'IQD') {
                $amt = $amt / $rate;
            }

            if ($e['record_type'] === 'debt') {
                $balances[$n] += $amt;
            } else if ($e['record_type'] === 'settlement') {
                $balances[$n] -= $amt;
            }
        }

        echo json_encode([
            'success'  => true,
            'entries'  => $entries,
            'names'    => $names,
            'balances' => $balances
        ]);
        exit;
    }

    echo json_encode(['error' => 'Invalid ledger action']);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
