<?php
// ============================================================
//  api/material_finance.php — Payment tracking for Additives, Cement, Stone
//  Tables: additives_payments, cemet_payments, stone_payments
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action     = $_GET['action'] ?? '';
$tableParam = $_GET['table']  ?? '';
$uid        = fn() => 'mp' . substr(md5(uniqid(mt_rand(), true)), 0, 12);

$tableMap = [
    'transport' => ['entry' => 'entries',                'payment' => 'transport_payments'],
    'additives' => ['entry' => 'additives_entries',      'payment' => 'additives_payments'],
    'cemet'     => ['entry' => 'cemet_entries',          'payment' => 'cemet_payments'],
    'stone'     => ['entry' => 'crushed_stone_entries',  'payment' => 'stone_payments'],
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
        $stmt   = $db->query("SELECT * FROM `$entryTable` ORDER BY entry_date DESC, id DESC");
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($entries as &$e) {
            $exRate = (float)($e['exchange_rate'] ?? 1480) ?: 1480;

            $totalIqd = $e['currency'] === 'IQD'
                ? (float)$e['total']
                : (float)$e['total'] * $exRate;

            $ps = $db->prepare("
                SELECT COALESCE(SUM(
                    CASE WHEN currency = 'IQD' THEN amount
                         ELSE amount * COALESCE(NULLIF(exchange_rate, 0), ?)
                    END
                ), 0)
                FROM `$paymentTable` WHERE entry_id = ?
            ");
            $ps->execute([$exRate, $e['id']]);
            $paidIqd = (float)$ps->fetchColumn();

            $e['total_iqd']   = $totalIqd;
            $e['total_usd']   = $exRate > 0 ? $totalIqd / $exRate : 0;
            $e['paid_iqd']    = $paidIqd;
            $e['paid_usd']    = $exRate > 0 ? $paidIqd / $exRate : 0;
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
        $stmt    = $db->prepare("SELECT * FROM `$paymentTable` WHERE entry_id = ? ORDER BY payment_date DESC, id DESC");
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
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
           ->execute([
               $uid(),
               $d['entry_id']              ?? '',
               $d['date']                  ?? date('Y-m-d'),
               (float)($d['amount']        ?? 0),
               $d['currency']              ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480),
               $d['invoice']               ?? '',
               $d['note']                  ?? '',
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
            SET payment_date = ?, amount = ?, currency = ?, exchange_rate = ?, invoice = ?, note = ?
            WHERE id = ?")
           ->execute([
               $d['date']                  ?? date('Y-m-d'),
               (float)($d['amount']        ?? 0),
               $d['currency']              ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480),
               $d['invoice']               ?? '',
               $d['note']                  ?? '',
               $d['id'],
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
        $db->prepare("DELETE FROM `$paymentTable` WHERE id = ?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  GET ALL PAYMENTS (joined with entry details) — payment report
// ============================================================
if ($action === 'get_mat_all_payments') {
    requireAuth();
    try {
        $stmt = $db->query("
            SELECT
                p.id, p.entry_id, p.payment_date, p.amount, p.currency,
                p.exchange_rate, p.invoice AS pay_invoice, p.note AS pay_note,
                e.name, e.company, e.location, e.entry_date,
                e.quantity, e.price, e.currency AS entry_currency,
                e.invoice AS entry_invoice
            FROM `$paymentTable` p
            LEFT JOIN `$entryTable` e ON p.entry_id = e.id
            ORDER BY p.payment_date DESC, p.id DESC
        ");
        $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Enrich with IQD equivalent
        foreach ($payments as &$p) {
            $rate     = (float)($p['exchange_rate'] ?? 1480) ?: 1480;
            $amt      = (float)$p['amount'];
            $amtIqd   = $p['currency'] === 'IQD' ? $amt : $amt * $rate;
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
//  PAY ALL — create a full-balance payment for every unpaid entry
// ============================================================
if ($action === 'pay_all_mat') {
    requireRole(['admin', 'editor']);
    try {
        $d           = json_decode(file_get_contents('php://input'), true);
        $totalAmount = (float)($d['total_amount']  ?? 0);
        $date        = $d['date']                  ?? date('Y-m-d');
        $currency    = $d['currency']              ?? 'IQD';
        $exRate      = (float)($d['exchange_rate'] ?? 1480) ?: 1480;
        $invoice     = $d['invoice']               ?? '';
        $note        = $d['note']                  ?? '';

        if ($totalAmount <= 0) {
            echo json_encode(['error' => 'Payment amount must be greater than zero']);
            exit;
        }

        // Convert total payment to IQD for proportional distribution
        $totalIqdPayment = $currency === 'IQD' ? $totalAmount : $totalAmount * $exRate;

        // Collect unpaid entries with their balances
        $stmt    = $db->query("SELECT * FROM `$entryTable`");
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $unpaid = [];
        $totalBalIqd = 0.0;

        foreach ($entries as $e) {
            $eRate    = (float)($e['exchange_rate'] ?? 1480) ?: 1480;
            $totalIqd = $e['currency'] === 'IQD'
                ? (float)$e['total']
                : (float)$e['total'] * $eRate;

            $ps = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN currency = 'IQD' THEN amount
                     ELSE amount * COALESCE(NULLIF(exchange_rate, 0), ?)
                END
            ), 0) FROM `$paymentTable` WHERE entry_id = ?");
            $ps->execute([$eRate, $e['id']]);
            $paidIqd = (float)$ps->fetchColumn();

            $balIqd = $totalIqd - $paidIqd;
            if ($balIqd <= 0.01) continue;

            $unpaid[]     = ['id' => $e['id'], 'balance_iqd' => $balIqd];
            $totalBalIqd += $balIqd;
        }

        if (empty($unpaid)) {
            echo json_encode(['success' => true, 'count' => 0]);
            exit;
        }

        // Distribute: if payment >= total balance, each entry gets its full balance
        // Otherwise distribute proportionally
        $count = 0;
        foreach ($unpaid as $u) {
            $shareIqd = $totalBalIqd > 0
                ? min($u['balance_iqd'], $totalIqdPayment * ($u['balance_iqd'] / $totalBalIqd))
                : 0;

            if ($shareIqd <= 0.01) continue;

            // Store in the user's chosen currency
            $payAmount = $currency === 'IQD' ? $shareIqd : ($exRate > 0 ? $shareIqd / $exRate : 0);

            $db->prepare("INSERT INTO `$paymentTable`
                (id, entry_id, payment_date, amount, currency, exchange_rate, invoice, note)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
               ->execute([$uid(), $u['id'], $date, $payAmount, $currency, $exRate, $invoice, $note]);
            $count++;
        }

        echo json_encode(['success' => true, 'count' => $count]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  COMPANY TABLE MAP
// ============================================================
$companyTableMap = [
    'transport' => 'transport_companies',
    'additives' => 'additives_companies',
    'cemet'     => 'cemet_companies',
    'stone'     => 'stone_companies',
];
$companyTable = $companyTableMap[$tableParam] ?? null;

// ============================================================
//  GET ALL COMPANIES (with balance summary)
// ============================================================
if ($action === 'get_mat_companies') {
    requireAuth();
    if (!$companyTable) { echo json_encode(['error' => 'Invalid table']); exit; }
    try {
        // Entries can exist without a supplier file (e.g. recorded before supplier
        // files were introduced). Create the missing files so no entry is hidden.
        $db->exec("INSERT INTO `$companyTable` (id, name)
            SELECT CONCAT('mp', LEFT(MD5(CONCAT(UUID(), MIN(e.name))), 12)), MIN(e.name)
            FROM `$entryTable` e
            LEFT JOIN `$companyTable` c ON c.name = e.name
            WHERE c.id IS NULL AND TRIM(e.name) <> ''
            GROUP BY e.name");

        $companies = $db->query("SELECT * FROM `$companyTable` ORDER BY name ASC")->fetchAll(PDO::FETCH_ASSOC);

        foreach ($companies as &$c) {
            $defRate = (float)$c['exchange_rate'] ?: 1480;

            // Opening balance in IQD
            $openingIqd = $c['opening_currency'] === 'IQD'
                ? (float)$c['opening_balance']
                : (float)$c['opening_balance'] * $defRate;

            // Sum all entries where name = supplier file name
            $es = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN currency = 'IQD' THEN total
                     ELSE total * COALESCE(NULLIF(exchange_rate,0), ?)
                END
            ), 0) FROM `$entryTable` WHERE name = ?");
            $es->execute([$defRate, $c['name']]);
            $entriesIqd = (float)$es->fetchColumn();

            // Sum all payments for those entries
            $ps = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN p.currency = 'IQD' THEN p.amount
                     ELSE p.amount * COALESCE(NULLIF(p.exchange_rate,0), ?)
                END
            ), 0)
            FROM `$paymentTable` p
            JOIN `$entryTable` e ON e.id = p.entry_id
            WHERE e.name = ?");
            $ps->execute([$defRate, $c['name']]);
            $paidIqd = (float)$ps->fetchColumn();

            $netIqd = $openingIqd + $entriesIqd - $paidIqd;

            $c['opening_iqd'] = $openingIqd;
            $c['opening_usd'] = $defRate > 0 ? $openingIqd / $defRate : 0;
            $c['entries_iqd'] = $entriesIqd;
            $c['entries_usd'] = $defRate > 0 ? $entriesIqd / $defRate : 0;
            $c['paid_iqd']    = $paidIqd;
            $c['paid_usd']    = $defRate > 0 ? $paidIqd   / $defRate : 0;
            $c['net_iqd']     = $netIqd;
            $c['net_usd']     = $defRate > 0 ? $netIqd    / $defRate : 0;
        }
        unset($c);

        echo json_encode(['success' => true, 'companies' => $companies]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  SAVE COMPANY (create or update)
// ============================================================
if ($action === 'save_mat_company') {
    requireRole(['admin', 'editor']);
    if (!$companyTable) { echo json_encode(['error' => 'Invalid table']); exit; }
    try {
        $d    = json_decode(file_get_contents('php://input'), true);
        $id   = $d['id'] ?? '';
        $name = trim($d['name'] ?? '');
        if (!$name) { echo json_encode(['error' => 'Company name is required.']); exit; }

        $phone   = trim($d['phone']             ?? '');
        $opening = (float)($d['opening_balance'] ?? 0);
        $cur     = $d['opening_currency']        ?? 'IQD';
        $exRate  = (float)($d['exchange_rate']   ?? 1480);
        $note    = trim($d['note']               ?? '');

        if ($id) {
            $stmt = $db->prepare("SELECT name FROM `$companyTable` WHERE id=?");
            $stmt->execute([$id]);
            $oldName = $stmt->fetchColumn();

            // Entries are linked by name, so renaming onto another supplier would merge the two
            $dup = $db->prepare("SELECT COUNT(*) FROM `$companyTable` WHERE name=? AND id<>?");
            $dup->execute([$name, $id]);
            if ($oldName !== $name && $dup->fetchColumn() > 0) {
                echo json_encode(['error' => 'Another supplier already has this name.']);
                exit;
            }

            $db->beginTransaction();
            $db->prepare("UPDATE `$companyTable`
                SET name=?, phone=?, opening_balance=?, opening_currency=?, exchange_rate=?, note=?
                WHERE id=?")
               ->execute([$name, $phone, $opening, $cur, $exRate, $note, $id]);
            // Keep the supplier's entries linked after a rename
            if ($oldName !== false && $oldName !== $name) {
                $db->prepare("UPDATE `$entryTable` SET name=? WHERE name=?")->execute([$name, $oldName]);
            }
            $db->commit();
        } else {
            $db->prepare("INSERT INTO `$companyTable`
                (id, name, phone, opening_balance, opening_currency, exchange_rate, note)
                VALUES (?,?,?,?,?,?,?)")
               ->execute([$uid(), $name, $phone, $opening, $cur, $exRate, $note]);
        }

        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  DELETE COMPANY (cascades to entries + payments)
// ============================================================
if ($action === 'delete_mat_company') {
    requireRole(['admin', 'editor']);
    if (!$companyTable) { echo json_encode(['error' => 'Invalid table']); exit; }
    try {
        $id   = $_GET['id'] ?? '';
        $stmt = $db->prepare("SELECT name FROM `$companyTable` WHERE id=?");
        $stmt->execute([$id]);
        $company = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($company) {
            $db->prepare("DELETE p FROM `$paymentTable` p
                JOIN `$entryTable` e ON e.id = p.entry_id
                WHERE e.name = ?")->execute([$company['name']]);
            $db->prepare("DELETE FROM `$entryTable` WHERE name = ?")->execute([$company['name']]);
        }
        $db->prepare("DELETE FROM `$companyTable` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

echo json_encode(['error' => 'Unknown material finance action: ' . htmlspecialchars($action)]);
