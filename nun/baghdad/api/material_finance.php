<?php
// ============================================================
//  baghdad/api/material_finance.php — Payment tracking for Cement
//  Tables: baghdad_cemet, baghdad_cemet_payments
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action     = $_GET['action'] ?? '';
$tableParam = $_GET['table']  ?? '';
$uid        = fn() => 'mp' . substr(md5(uniqid(mt_rand(), true)), 0, 12);

$tableMap = [
    'cemet' => ['entry' => 'baghdad_cemet', 'payment' => 'baghdad_cemet_payments'],
];

if (!isset($tableMap[$tableParam])) {
    echo json_encode(['error' => 'Invalid table: ' . htmlspecialchars($tableParam)]);
    exit;
}

$entryTable   = $tableMap[$tableParam]['entry'];
$paymentTable = $tableMap[$tableParam]['payment'];

// ============================================================
//  GET ENTRIES WITH PAYMENT TOTALS
// ============================================================
if ($action === 'get_mat_entries_finance') {
    requireAuth();
    try {
        $entries = $db->query("SELECT * FROM `$entryTable` ORDER BY entry_date DESC, id DESC")
                      ->fetchAll(PDO::FETCH_ASSOC);

        foreach ($entries as &$e) {
            $exRate   = (float)($e['exchange_rate'] ?? 1480) ?: 1480;
            $totalIqd = $e['currency'] === 'IQD'
                ? (float)$e['total']
                : (float)$e['total'] * $exRate;

            $ps = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN currency='IQD' THEN amount ELSE amount * COALESCE(NULLIF(exchange_rate,0),?) END
            ),0) FROM `$paymentTable` WHERE entry_id=?");
            $ps->execute([$exRate, $e['id']]);
            $paidIqd = (float)$ps->fetchColumn();

            $e['total_iqd']   = $totalIqd;
            $e['total_usd']   = $exRate > 0 ? $totalIqd / $exRate : 0;
            $e['paid_iqd']    = $paidIqd;
            $e['paid_usd']    = $exRate > 0 ? $paidIqd  / $exRate : 0;
            $e['balance_iqd'] = $totalIqd - $paidIqd;
            $e['balance_usd'] = $exRate > 0 ? ($totalIqd - $paidIqd) / $exRate : 0;
        }
        unset($e);
        echo json_encode(['success' => true, 'entries' => $entries]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  GET PAYMENTS FOR AN ENTRY
// ============================================================
if ($action === 'get_mat_payments') {
    requireAuth();
    try {
        $entryId = $_GET['entry_id'] ?? '';
        $stmt = $db->prepare("SELECT * FROM `$paymentTable` WHERE entry_id=? ORDER BY payment_date DESC, id DESC");
        $stmt->execute([$entryId]);
        echo json_encode(['success' => true, 'payments' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  SAVE PAYMENT
// ============================================================
if ($action === 'save_mat_payment') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);
        $db->prepare("INSERT INTO `$paymentTable`
            (id, entry_id, payment_date, amount, currency, exchange_rate, invoice, note)
            VALUES (?,?,?,?,?,?,?,?)")
           ->execute([
               $uid(), $d['entry_id'] ?? '', $d['date'] ?? date('Y-m-d'),
               (float)($d['amount'] ?? 0), $d['currency'] ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480), $d['invoice'] ?? '', $d['note'] ?? '',
           ]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  UPDATE PAYMENT
// ============================================================
if ($action === 'update_mat_payment') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);
        $db->prepare("UPDATE `$paymentTable`
            SET payment_date=?, amount=?, currency=?, exchange_rate=?, invoice=?, note=? WHERE id=?")
           ->execute([
               $d['date'] ?? date('Y-m-d'), (float)($d['amount'] ?? 0),
               $d['currency'] ?? 'IQD', (float)($d['exchange_rate'] ?? 1480),
               $d['invoice'] ?? '', $d['note'] ?? '', $d['id'],
           ]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  DELETE PAYMENT
// ============================================================
if ($action === 'delete_mat_payment') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `$paymentTable` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  GET ALL PAYMENTS (joined with entry) — payment history report
// ============================================================
if ($action === 'get_mat_all_payments') {
    requireAuth();
    try {
        $stmt = $db->query("
            SELECT p.id, p.entry_id, p.payment_date, p.amount, p.currency,
                   p.exchange_rate, p.invoice AS pay_invoice, p.note AS pay_note,
                   e.name, e.company, e.location, e.entry_date,
                   e.quantity, e.price, e.currency AS entry_currency, e.invoice AS entry_invoice
            FROM `$paymentTable` p
            LEFT JOIN `$entryTable` e ON p.entry_id = e.id
            ORDER BY p.payment_date DESC, p.id DESC
        ");
        $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($payments as &$p) {
            $rate          = (float)($p['exchange_rate'] ?? 1480) ?: 1480;
            $amt           = (float)$p['amount'];
            $amtIqd        = $p['currency'] === 'IQD' ? $amt : $amt * $rate;
            $p['amount_iqd'] = $amtIqd;
            $p['amount_usd'] = $rate > 0 ? $amtIqd / $rate : 0;
        }
        unset($p);
        echo json_encode(['success' => true, 'payments' => $payments]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  PAY ALL
// ============================================================
if ($action === 'pay_all_mat') {
    requireRole(['admin', 'editor']);
    try {
        $d       = json_decode(file_get_contents('php://input'), true);
        $total   = (float)($d['total_amount']  ?? 0);
        $date    = $d['date']                  ?? date('Y-m-d');
        $cur     = $d['currency']              ?? 'IQD';
        $exRate  = (float)($d['exchange_rate'] ?? 1480) ?: 1480;
        $invoice = $d['invoice']               ?? '';
        $note    = $d['note']                  ?? '';

        if ($total <= 0) { echo json_encode(['error' => 'Amount must be greater than zero']); exit; }

        $totalIqdPay = $cur === 'IQD' ? $total : $total * $exRate;
        $entries     = $db->query("SELECT * FROM `$entryTable`")->fetchAll(PDO::FETCH_ASSOC);
        $unpaid      = [];
        $totalBalIqd = 0.0;

        foreach ($entries as $e) {
            $eRate    = (float)($e['exchange_rate'] ?? 1480) ?: 1480;
            $totalIqd = $e['currency'] === 'IQD' ? (float)$e['total'] : (float)$e['total'] * $eRate;
            $ps = $db->prepare("SELECT COALESCE(SUM(CASE WHEN currency='IQD' THEN amount ELSE amount * COALESCE(NULLIF(exchange_rate,0),?) END),0) FROM `$paymentTable` WHERE entry_id=?");
            $ps->execute([$eRate, $e['id']]);
            $paidIqd = (float)$ps->fetchColumn();
            $balIqd  = $totalIqd - $paidIqd;
            if ($balIqd <= 0.01) continue;
            $unpaid[]     = ['id' => $e['id'], 'balance_iqd' => $balIqd];
            $totalBalIqd += $balIqd;
        }

        if (empty($unpaid)) { echo json_encode(['success' => true, 'count' => 0]); exit; }

        $count = 0;
        foreach ($unpaid as $u) {
            $shareIqd  = $totalBalIqd > 0 ? min($u['balance_iqd'], $totalIqdPay * ($u['balance_iqd'] / $totalBalIqd)) : 0;
            if ($shareIqd <= 0.01) continue;
            $payAmount = $cur === 'IQD' ? $shareIqd : ($exRate > 0 ? $shareIqd / $exRate : 0);
            $db->prepare("INSERT INTO `$paymentTable` (id,entry_id,payment_date,amount,currency,exchange_rate,invoice,note) VALUES (?,?,?,?,?,?,?,?)")
               ->execute([$uid(), $u['id'], $date, $payAmount, $cur, $exRate, $invoice, $note]);
            $count++;
        }
        echo json_encode(['success' => true, 'count' => $count]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

echo json_encode(['error' => 'Unknown material finance action']);
