<?php
// ============================================================
//  api/gasoline_accounting.php — Gasoline Accounting (Erbil)
//  Tables: erbil_gasoline, erbil_gasoline_payments
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';
$uid    = fn() => 'g' . substr(md5(uniqid(mt_rand(), true)), 0, 12);

// ============================================================
//  GET ALL ENTRIES (with payment totals)
// ============================================================
if ($action === 'get_gasoline_entries') {
    requireAuth();
    try {
        $stmt = $db->query("SELECT * FROM `erbil_gasoline` ORDER BY entry_date DESC, id DESC");
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($entries as &$e) {
            $exRate = (float)$e['exchange_rate'] ?: 1480;

            $totalIqd = $e['currency'] === 'IQD'
                ? (float)$e['total']
                : (float)$e['total'] * $exRate;

            $ps = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN currency = 'IQD' THEN amount
                     ELSE amount * COALESCE(NULLIF(exchange_rate,0), ?)
                END
            ), 0) FROM `erbil_gasoline_payments` WHERE entry_id = ?");
            $ps->execute([$exRate, $e['id']]);
            $paidIqd = (float)$ps->fetchColumn();

            $e['total_iqd']   = $totalIqd;
            $e['total_usd']   = $exRate > 0 ? $totalIqd / $exRate : 0;
            $e['paid_iqd']    = $paidIqd;
            $e['paid_usd']    = $exRate > 0 ? $paidIqd  / $exRate : 0;
            $e['balance_iqd'] = $totalIqd - $paidIqd;
            $e['balance_usd'] = $exRate > 0 ? ($totalIqd - $paidIqd) / $exRate : 0;
            $e['paid']    = $paidIqd;
            $e['balance'] = $totalIqd - $paidIqd;
        }
        unset($e);

        echo json_encode(['success' => true, 'entries' => $entries]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  SAVE ENTRY
// ============================================================
if ($action === 'save_gasoline_entry') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);

        $liter          = (float)($d['liter']            ?? 0);
        $capacity       = (float)($d['capacity']         ?? 0);
        $pricePerBarrel = (float)($d['price_per_barrel'] ?? 0);
        $pricePerLiter  = $capacity > 0 ? $pricePerBarrel / $capacity : 0;
        $total          = $liter * $pricePerLiter;

        $db->prepare("INSERT INTO `erbil_gasoline`
            (id, entry_date, location, site_location, liter, capacity, m_per_barrel,
             price_per_barrel, price_per_liter, total, currency, exchange_rate, note, invoice)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
           ->execute([
               $uid(),
               $d['date']             ?? '',
               $d['location']         ?? '',
               $d['site_location']    ?? '',
               $liter,
               $capacity,
               (float)($d['m_per_barrel'] ?? 0),
               $pricePerBarrel, $pricePerLiter, $total,
               $d['currency']         ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480),
               $d['note']             ?? '',
               $d['invoice']          ?? ''
           ]);

        echo json_encode(['success' => true, 'price_per_liter' => $pricePerLiter, 'total' => $total]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  UPDATE ENTRY
// ============================================================
if ($action === 'update_gasoline_entry') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);

        $liter          = (float)($d['liter']            ?? 0);
        $capacity       = (float)($d['capacity']         ?? 0);
        $pricePerBarrel = (float)($d['price_per_barrel'] ?? 0);
        $pricePerLiter  = $capacity > 0 ? $pricePerBarrel / $capacity : 0;
        $total          = $liter * $pricePerLiter;

        $db->prepare("UPDATE `erbil_gasoline` SET
            entry_date=?, location=?, site_location=?, liter=?, capacity=?, m_per_barrel=?,
            price_per_barrel=?, price_per_liter=?, total=?,
            currency=?, exchange_rate=?, note=?, invoice=?
            WHERE id=?")
           ->execute([
               $d['date']           ?? '',
               $d['location']       ?? '',
               $d['site_location']  ?? '',
               $liter, $capacity,
               (float)($d['m_per_barrel'] ?? 0),
               $pricePerBarrel, $pricePerLiter, $total,
               $d['currency']       ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480),
               $d['note']           ?? '',
               $d['invoice']        ?? '',
               $d['id']
           ]);

        echo json_encode(['success' => true, 'price_per_liter' => $pricePerLiter, 'total' => $total]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  DELETE ENTRY
// ============================================================
if ($action === 'delete_gasoline_entry') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `erbil_gasoline_payments` WHERE entry_id=?")->execute([$id]);
        $db->prepare("DELETE FROM `erbil_gasoline` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  GET PAYMENTS FOR AN ENTRY
// ============================================================
if ($action === 'get_gasoline_payments') {
    requireAuth();
    try {
        $entryId = $_GET['entry_id'] ?? '';
        $stmt = $db->prepare("SELECT * FROM `erbil_gasoline_payments` WHERE entry_id=? ORDER BY payment_date DESC");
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
if ($action === 'save_gasoline_payment') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);

        $db->prepare("INSERT INTO `erbil_gasoline_payments`
            (id, entry_id, payment_date, amount, currency, exchange_rate, invoice, note)
            VALUES (?,?,?,?,?,?,?,?)")
           ->execute([
               $uid(),
               $d['entry_id']          ?? '',
               $d['date']              ?? date('Y-m-d'),
               (float)($d['amount']    ?? 0),
               $d['currency']          ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480),
               $d['invoice']           ?? '',
               $d['note']              ?? ''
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
if ($action === 'update_gasoline_payment') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);
        $db->prepare("UPDATE `erbil_gasoline_payments`
            SET payment_date=?, amount=?, currency=?, exchange_rate=?, invoice=?, note=?
            WHERE id=?")
           ->execute([
               $d['date']          ?? date('Y-m-d'),
               (float)($d['amount']        ?? 0),
               $d['currency']      ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480),
               $d['invoice']       ?? '',
               $d['note']          ?? '',
               $d['id']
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
if ($action === 'delete_gasoline_payment') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `erbil_gasoline_payments` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  GET ALL COMPANIES (with balance summary)
// ============================================================
if ($action === 'get_gasoline_companies') {
    requireAuth();
    try {
        $companies = $db->query("SELECT * FROM `erbil_gasoline_companies` ORDER BY name ASC")->fetchAll(PDO::FETCH_ASSOC);

        foreach ($companies as &$c) {
            $defRate = (float)$c['exchange_rate'] ?: 1480;

            // Opening balance in IQD
            $openingIqd = $c['opening_currency'] === 'IQD'
                ? (float)$c['opening_balance']
                : (float)$c['opening_balance'] * $defRate;

            // Sum all entries where location = company name
            $es = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN currency = 'IQD' THEN total
                     ELSE total * COALESCE(NULLIF(exchange_rate,0), ?)
                END
            ), 0) FROM `erbil_gasoline` WHERE location = ?");
            $es->execute([$defRate, $c['name']]);
            $entriesIqd = (float)$es->fetchColumn();

            // Sum all payments for those entries
            $ps = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN p.currency = 'IQD' THEN p.amount
                     ELSE p.amount * COALESCE(NULLIF(p.exchange_rate,0), ?)
                END
            ), 0)
            FROM `erbil_gasoline_payments` p
            JOIN `erbil_gasoline` e ON e.id = p.entry_id
            WHERE e.location = ?");
            $ps->execute([$defRate, $c['name']]);
            $paidIqd = (float)$ps->fetchColumn();

            $netIqd = $openingIqd + $entriesIqd - $paidIqd;

            $c['opening_iqd']  = $openingIqd;
            $c['opening_usd']  = $defRate > 0 ? $openingIqd / $defRate : 0;
            $c['entries_iqd']  = $entriesIqd;
            $c['entries_usd']  = $defRate > 0 ? $entriesIqd / $defRate : 0;
            $c['paid_iqd']     = $paidIqd;
            $c['paid_usd']     = $defRate > 0 ? $paidIqd   / $defRate : 0;
            $c['net_iqd']      = $netIqd;
            $c['net_usd']      = $defRate > 0 ? $netIqd    / $defRate : 0;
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
if ($action === 'save_gasoline_company') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);
        $id = $d['id'] ?? '';

        $name     = trim($d['name']             ?? '');
        $phone    = trim($d['phone']            ?? '');
        $opening  = (float)($d['opening_balance'] ?? 0);
        $cur      = $d['opening_currency']      ?? 'IQD';
        $exRate   = (float)($d['exchange_rate'] ?? 1480);
        $note     = trim($d['note']             ?? '');

        if (!$name) { echo json_encode(['error' => 'Company name is required.']); exit; }

        if ($id) {
            $db->prepare("UPDATE `erbil_gasoline_companies`
                SET name=?, phone=?, opening_balance=?, opening_currency=?, exchange_rate=?, note=?
                WHERE id=?")
               ->execute([$name, $phone, $opening, $cur, $exRate, $note, $id]);
        } else {
            $db->prepare("INSERT INTO `erbil_gasoline_companies`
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
//  DELETE COMPANY
// ============================================================
if ($action === 'delete_gasoline_company') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        // Get company name to cascade-delete its entries and payments
        $stmt = $db->prepare("SELECT name FROM `erbil_gasoline_companies` WHERE id=?");
        $stmt->execute([$id]);
        $company = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($company) {
            // Delete payments linked to this company's entries
            $db->prepare("DELETE p FROM `erbil_gasoline_payments` p
                JOIN `erbil_gasoline` e ON e.id = p.entry_id
                WHERE e.location = ?")->execute([$company['name']]);
            // Delete the entries themselves
            $db->prepare("DELETE FROM `erbil_gasoline` WHERE location = ?")->execute([$company['name']]);
        }
        $db->prepare("DELETE FROM `erbil_gasoline_companies` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

header('Content-Type: application/json');
echo json_encode(['error' => 'Unknown gasoline action']);
