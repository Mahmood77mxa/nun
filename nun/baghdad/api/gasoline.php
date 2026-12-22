<?php
// ============================================================
//  baghdad/api/gasoline.php — Gasoline Accounting Module
//  Fields: Date, Liter, Capacity, m/barrel, Price/Barrel,
//          Price/Liter (auto), Total (auto), Location
//  Payments: Record payments against each entry
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';
$uid    = fn() => 'g' . substr(md5(uniqid(mt_rand(), true)), 0, 12);

// ============================================================
//  GET ALL ENTRIES (with payment totals attached)
// ============================================================
if ($action === 'get_gasoline_entries') {
    requireAuth();
    try {
        $stmt = $db->query("SELECT * FROM `baghdad_gasoline` ORDER BY entry_date DESC, id DESC");
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($entries as &$e) {
            $exRate = (float)$e['exchange_rate'] ?: 1480;

            // Entry total normalised to IQD
            $totalIqd = $e['currency'] === 'IQD'
                ? (float)$e['total']
                : (float)$e['total'] * $exRate;

            // Payments summed and normalised to IQD (each payment carries its own exchange_rate)
            $ps = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN currency = 'IQD' THEN amount
                     ELSE amount * COALESCE(NULLIF(exchange_rate,0), ?)
                END
            ), 0) FROM `baghdad_gasoline_payments` WHERE entry_id = ?");
            $ps->execute([$exRate, $e['id']]);
            $paidIqd = (float)$ps->fetchColumn();

            $e['total_iqd']   = $totalIqd;
            $e['total_usd']   = $exRate > 0 ? $totalIqd / $exRate : 0;
            $e['paid_iqd']    = $paidIqd;
            $e['paid_usd']    = $exRate > 0 ? $paidIqd  / $exRate : 0;
            $e['balance_iqd'] = $totalIqd - $paidIqd;
            $e['balance_usd'] = $exRate > 0 ? ($totalIqd - $paidIqd) / $exRate : 0;
            // Legacy fields kept for JS backward-compat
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

        $id             = $uid();
        $date           = $d['date']            ?? '';
        $location       = $d['location']        ?? '';
        $liter          = (float)($d['liter']            ?? 0);
        $capacity       = (float)($d['capacity']         ?? 0);
        $mPerBarrel     = (float)($d['m_per_barrel']     ?? 0);
        $pricePerBarrel = (float)($d['price_per_barrel'] ?? 0);
        $pricePerLiter  = $capacity > 0 ? $pricePerBarrel / $capacity : 0;
        $total          = $liter * $pricePerLiter;
        $currency       = $d['currency']       ?? 'IQD';
        $exchangeRate   = (float)($d['exchange_rate']   ?? 1480);
        $note           = $d['note']           ?? '';

        $db->prepare("INSERT INTO `baghdad_gasoline`
            (id, entry_date, location, liter, capacity, m_per_barrel,
             price_per_barrel, price_per_liter, total, currency, exchange_rate, note, invoice)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
           ->execute([$id, $date, $location, $liter, $capacity, $mPerBarrel,
                      $pricePerBarrel, $pricePerLiter, $total, $currency, $exchangeRate, $note,
                      $d['invoice'] ?? '']);

        echo json_encode(['success' => true, 'id' => $id,
                          'price_per_liter' => $pricePerLiter, 'total' => $total]);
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
        $mPerBarrel     = (float)($d['m_per_barrel']     ?? 0);
        $pricePerBarrel = (float)($d['price_per_barrel'] ?? 0);
        $pricePerLiter  = $capacity > 0 ? $pricePerBarrel / $capacity : 0;
        $total          = $liter * $pricePerLiter;

        $db->prepare("UPDATE `baghdad_gasoline` SET
            entry_date=?, location=?, liter=?, capacity=?, m_per_barrel=?,
            price_per_barrel=?, price_per_liter=?, total=?,
            currency=?, exchange_rate=?, note=?, invoice=?
            WHERE id=?")
           ->execute([
               $d['date']          ?? '',
               $d['location']      ?? '',
               $liter, $capacity, $mPerBarrel,
               $pricePerBarrel, $pricePerLiter, $total,
               $d['currency']      ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480),
               $d['note']          ?? '',
               $d['invoice']       ?? '',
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
        $db->prepare("DELETE FROM `baghdad_gasoline_payments` WHERE entry_id=?")->execute([$id]);
        $db->prepare("DELETE FROM `baghdad_gasoline` WHERE id=?")->execute([$id]);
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
        $stmt = $db->prepare("SELECT * FROM `baghdad_gasoline_payments` WHERE entry_id=? ORDER BY payment_date DESC");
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

        $db->prepare("INSERT INTO `baghdad_gasoline_payments`
            (id, entry_id, payment_date, amount, currency, exchange_rate, invoice, note)
            VALUES (?,?,?,?,?,?,?,?)")
           ->execute([
               $uid(),
               $d['entry_id']     ?? '',
               $d['date']         ?? date('Y-m-d'),
               (float)($d['amount']        ?? 0),
               $d['currency']     ?? 'IQD',
               (float)($d['exchange_rate'] ?? 1480),
               $d['invoice']      ?? '',
               $d['note']         ?? ''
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
        $db->prepare("UPDATE `baghdad_gasoline_payments`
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
        $db->prepare("DELETE FROM `baghdad_gasoline_payments` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  GASOLINE COMPANIES
// ============================================================
if ($action === 'get_gasoline_companies') {
    requireAuth();
    try {
        $companies = $db->query("SELECT * FROM `baghdad_gasoline_companies` ORDER BY name ASC")
                        ->fetchAll(PDO::FETCH_ASSOC);
        $defRate = 1480;
        foreach ($companies as &$c) {
            $name = $c['name'];

            // Gasoline totals (linked by location = company name)
            $s = $db->prepare("SELECT COALESCE(SUM(CASE WHEN currency='IQD' THEN total ELSE total * COALESCE(NULLIF(exchange_rate,0),?) END),0) FROM `baghdad_gasoline` WHERE location=?");
            $s->execute([$defRate, $name]);
            $gTotal = (float)$s->fetchColumn();

            $s = $db->prepare("SELECT COALESCE(SUM(CASE WHEN p.currency='IQD' THEN p.amount ELSE p.amount * COALESCE(NULLIF(p.exchange_rate,0),?) END),0) FROM `baghdad_gasoline_payments` p JOIN `baghdad_gasoline` g ON p.entry_id=g.id WHERE g.location=?");
            $s->execute([$defRate, $name]);
            $gPaid = (float)$s->fetchColumn();

            // Cement totals
            $s = $db->prepare("SELECT COALESCE(SUM(CASE WHEN currency='IQD' THEN total ELSE total * COALESCE(NULLIF(exchange_rate,0),?) END),0) FROM `baghdad_gasoline_cement` WHERE company_name=?");
            $s->execute([$defRate, $name]);
            $cTotal = (float)$s->fetchColumn();

            $s = $db->prepare("SELECT COALESCE(SUM(CASE WHEN p.currency='IQD' THEN p.amount ELSE p.amount * COALESCE(NULLIF(p.exchange_rate,0),?) END),0) FROM `baghdad_gasoline_cement_payments` p JOIN `baghdad_gasoline_cement` ce ON p.entry_id=ce.id WHERE ce.company_name=?");
            $s->execute([$defRate, $name]);
            $cPaid = (float)$s->fetchColumn();

            $totalIqd = $gTotal + $cTotal;
            $paidIqd  = $gPaid  + $cPaid;

            $c['entries_iqd']        = $totalIqd;
            $c['entries_usd']        = $defRate > 0 ? $totalIqd / $defRate : 0;
            $c['paid_iqd']           = $paidIqd;
            $c['paid_usd']           = $defRate > 0 ? $paidIqd  / $defRate : 0;
            $c['net_iqd']            = $totalIqd - $paidIqd;
            $c['net_usd']            = $defRate > 0 ? ($totalIqd - $paidIqd) / $defRate : 0;
            $c['gasoline_total_iqd'] = $gTotal;
            $c['gasoline_paid_iqd']  = $gPaid;
            $c['cement_total_iqd']   = $cTotal;
            $c['cement_paid_iqd']    = $cPaid;
        }
        unset($c);
        echo json_encode(['success' => true, 'companies' => $companies]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

if ($action === 'save_gasoline_company') {
    requireRole(['admin', 'editor']);
    try {
        $d    = json_decode(file_get_contents('php://input'), true);
        $name = trim($d['name'] ?? '');
        if (!$name) { echo json_encode(['error' => 'Company name required']); exit; }
        $id = $d['id'] ?? '';
        if ($id) {
            $db->prepare("UPDATE `baghdad_gasoline_companies` SET name=?, phone=?, note=? WHERE id=?")
               ->execute([$name, $d['phone'] ?? '', $d['note'] ?? '', $id]);
        } else {
            $id = $uid();
            $db->prepare("INSERT INTO `baghdad_gasoline_companies` (id, name, phone, note, created_at) VALUES (?,?,?,?,?)")
               ->execute([$id, $name, $d['phone'] ?? '', $d['note'] ?? '', date('Y-m-d')]);
        }
        echo json_encode(['success' => true, 'id' => $id]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

if ($action === 'delete_gasoline_company') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `baghdad_gasoline_companies` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  CEMENT ENTRIES (Gasoline Companies — financial files)
// ============================================================
if ($action === 'get_cement_entries') {
    requireAuth();
    try {
        $company = $_GET['company'] ?? '';
        if ($company !== '') {
            $stmt = $db->prepare("SELECT * FROM `baghdad_gasoline_cement` WHERE company_name=? ORDER BY entry_date DESC, id DESC");
            $stmt->execute([$company]);
        } else {
            $stmt = $db->query("SELECT * FROM `baghdad_gasoline_cement` ORDER BY entry_date DESC, id DESC");
        }
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($entries as &$e) {
            $exRate   = (float)($e['exchange_rate'] ?? 1480) ?: 1480;
            $totalIqd = $e['currency'] === 'IQD' ? (float)$e['total'] : (float)$e['total'] * $exRate;
            $ps = $db->prepare("SELECT COALESCE(SUM(CASE WHEN currency='IQD' THEN amount ELSE amount * COALESCE(NULLIF(exchange_rate,0),?) END),0) FROM `baghdad_gasoline_cement_payments` WHERE entry_id=?");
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

if ($action === 'save_cement_entry') {
    requireRole(['admin', 'editor']);
    try {
        $d           = json_decode(file_get_contents('php://input'), true);
        $quantity    = (float)($d['quantity']     ?? 0);
        $pricePerTon = (float)($d['price_per_ton'] ?? 0);
        $total       = $quantity * $pricePerTon;
        $db->prepare("INSERT INTO `baghdad_gasoline_cement`
            (id, entry_date, company_name, quantity, price_per_ton, total, currency, exchange_rate, invoice, note)
            VALUES (?,?,?,?,?,?,?,?,?,?)")
           ->execute([$uid(), $d['date'] ?? '', $d['company_name'] ?? '', $quantity, $pricePerTon, $total,
                      $d['currency'] ?? 'IQD', (float)($d['exchange_rate'] ?? 1480), $d['invoice'] ?? '', $d['note'] ?? '']);
        echo json_encode(['success' => true, 'total' => $total]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

if ($action === 'update_cement_entry') {
    requireRole(['admin', 'editor']);
    try {
        $d           = json_decode(file_get_contents('php://input'), true);
        $quantity    = (float)($d['quantity']     ?? 0);
        $pricePerTon = (float)($d['price_per_ton'] ?? 0);
        $total       = $quantity * $pricePerTon;
        $db->prepare("UPDATE `baghdad_gasoline_cement`
            SET entry_date=?, company_name=?, quantity=?, price_per_ton=?, total=?,
                currency=?, exchange_rate=?, invoice=?, note=? WHERE id=?")
           ->execute([$d['date'] ?? '', $d['company_name'] ?? '', $quantity, $pricePerTon, $total,
                      $d['currency'] ?? 'IQD', (float)($d['exchange_rate'] ?? 1480),
                      $d['invoice'] ?? '', $d['note'] ?? '', $d['id']]);
        echo json_encode(['success' => true, 'total' => $total]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

if ($action === 'delete_cement_entry') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `baghdad_gasoline_cement_payments` WHERE entry_id=?")->execute([$id]);
        $db->prepare("DELETE FROM `baghdad_gasoline_cement` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

if ($action === 'get_cement_payments') {
    requireAuth();
    try {
        $entryId = $_GET['entry_id'] ?? '';
        $stmt = $db->prepare("SELECT * FROM `baghdad_gasoline_cement_payments` WHERE entry_id=? ORDER BY payment_date DESC");
        $stmt->execute([$entryId]);
        echo json_encode(['success' => true, 'payments' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

if ($action === 'save_cement_payment') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);
        $db->prepare("INSERT INTO `baghdad_gasoline_cement_payments`
            (id, entry_id, payment_date, amount, currency, exchange_rate, invoice, note)
            VALUES (?,?,?,?,?,?,?,?)")
           ->execute([$uid(), $d['entry_id'] ?? '', $d['date'] ?? date('Y-m-d'),
                      (float)($d['amount'] ?? 0), $d['currency'] ?? 'IQD',
                      (float)($d['exchange_rate'] ?? 1480), $d['invoice'] ?? '', $d['note'] ?? '']);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

if ($action === 'update_cement_payment') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);
        $db->prepare("UPDATE `baghdad_gasoline_cement_payments`
            SET payment_date=?, amount=?, currency=?, exchange_rate=?, invoice=?, note=? WHERE id=?")
           ->execute([$d['date'] ?? date('Y-m-d'), (float)($d['amount'] ?? 0),
                      $d['currency'] ?? 'IQD', (float)($d['exchange_rate'] ?? 1480),
                      $d['invoice'] ?? '', $d['note'] ?? '', $d['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

if ($action === 'delete_cement_payment') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `baghdad_gasoline_cement_payments` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

header('Content-Type: application/json');
echo json_encode(['error' => 'Unknown gasoline action']);
