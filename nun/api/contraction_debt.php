<?php
// ============================================================
//  api/contraction_debt.php — Contraction Debt Module
//  Tables: erbil_contraction_debt_companies,
//          erbil_contraction_debt_entries,
//          erbil_contraction_debt_payments
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';
$uid    = fn() => 'cd' . substr(md5(uniqid(mt_rand(), true)), 0, 11);
$defRate = 1480;

// ============================================================
//  GET ALL COMPANIES (with totals)
// ============================================================
if ($action === 'get_cdebt_companies') {
    requireAuth();
    try {
        $companies = $db->query("SELECT * FROM `erbil_contraction_debt_companies` ORDER BY name ASC")->fetchAll(PDO::FETCH_ASSOC);

        foreach ($companies as &$c) {
            $es = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN currency = 'IQD' THEN amount
                     ELSE amount * COALESCE(NULLIF(exchange_rate,0), ?)
                END
            ), 0) FROM `erbil_contraction_debt_entries` WHERE company_id = ?");
            $es->execute([$defRate, $c['id']]);
            $entriesIqd = (float)$es->fetchColumn();

            $ps = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN p.currency = 'IQD' THEN p.amount
                     ELSE p.amount * COALESCE(NULLIF(p.exchange_rate,0), ?)
                END
            ), 0)
            FROM `erbil_contraction_debt_payments` p
            JOIN `erbil_contraction_debt_entries` e ON e.id = p.entry_id
            WHERE e.company_id = ?");
            $ps->execute([$defRate, $c['id']]);
            $paidIqd = (float)$ps->fetchColumn();

            $netIqd = $entriesIqd - $paidIqd;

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
if ($action === 'save_cdebt_company') {
    requireRole(['admin', 'editor']);
    try {
        $d     = json_decode(file_get_contents('php://input'), true);
        $id    = $d['id']    ?? '';
        $name  = trim($d['name']  ?? '');
        $phone = trim($d['phone'] ?? '');
        $note  = trim($d['note']  ?? '');

        if (!$name) { echo json_encode(['error' => 'Company name is required.']); exit; }

        if ($id) {
            $db->prepare("UPDATE `erbil_contraction_debt_companies` SET name=?, phone=?, note=? WHERE id=?")
               ->execute([$name, $phone, $note, $id]);
        } else {
            $db->prepare("INSERT INTO `erbil_contraction_debt_companies` (id, name, phone, note) VALUES (?,?,?,?)")
               ->execute([$uid(), $name, $phone, $note]);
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
if ($action === 'delete_cdebt_company') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `erbil_contraction_debt_companies` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  GET ENTRIES FOR A COMPANY
// ============================================================
if ($action === 'get_cdebt_entries') {
    requireAuth();
    try {
        $companyId = $_GET['company_id'] ?? '';
        $stmt = $db->prepare("SELECT * FROM `erbil_contraction_debt_entries` WHERE company_id=? ORDER BY entry_date DESC, id DESC");
        $stmt->execute([$companyId]);
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($entries as &$e) {
            $exRate   = (float)$e['exchange_rate'] ?: $defRate;
            $totalIqd = $e['currency'] === 'IQD' ? (float)$e['amount'] : (float)$e['amount'] * $exRate;

            $ps = $db->prepare("SELECT COALESCE(SUM(
                CASE WHEN currency = 'IQD' THEN amount
                     ELSE amount * COALESCE(NULLIF(exchange_rate,0), ?)
                END
            ), 0) FROM `erbil_contraction_debt_payments` WHERE entry_id = ?");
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
//  SAVE ENTRY
// ============================================================
if ($action === 'save_cdebt_entry') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);
        $mca = isset($d['monthly_contract_amount']) && $d['monthly_contract_amount'] !== '' ? (float)$d['monthly_contract_amount'] : null;
        $db->prepare("INSERT INTO `erbil_contraction_debt_entries`
            (id, company_id, entry_date, description, amount, currency, exchange_rate, monthly_contract_amount, invoice, note)
            VALUES (?,?,?,?,?,?,?,?,?,?)")
           ->execute([
               $uid(),
               $d['company_id']      ?? '',
               $d['date']            ?? '',
               trim($d['description'] ?? ''),
               (float)($d['amount']        ?? 0),
               $d['currency']        ?? 'IQD',
               (float)($d['exchange_rate'] ?? $defRate),
               $mca,
               trim($d['invoice']    ?? ''),
               trim($d['note']       ?? ''),
           ]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  UPDATE ENTRY
// ============================================================
if ($action === 'update_cdebt_entry') {
    requireRole(['admin', 'editor']);
    try {
        $d = json_decode(file_get_contents('php://input'), true);
        $mca = isset($d['monthly_contract_amount']) && $d['monthly_contract_amount'] !== '' ? (float)$d['monthly_contract_amount'] : null;
        $db->prepare("UPDATE `erbil_contraction_debt_entries`
            SET entry_date=?, description=?, amount=?, currency=?, exchange_rate=?, monthly_contract_amount=?, invoice=?, note=?
            WHERE id=?")
           ->execute([
               $d['date']            ?? '',
               trim($d['description'] ?? ''),
               (float)($d['amount']        ?? 0),
               $d['currency']        ?? 'IQD',
               (float)($d['exchange_rate'] ?? $defRate),
               $mca,
               trim($d['invoice']    ?? ''),
               trim($d['note']       ?? ''),
               $d['id'],
           ]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  DELETE ENTRY
// ============================================================
if ($action === 'delete_cdebt_entry') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `erbil_contraction_debt_payments` WHERE entry_id=?")->execute([$id]);
        $db->prepare("DELETE FROM `erbil_contraction_debt_entries` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

// ============================================================
//  GET PAYMENTS FOR AN ENTRY
// ============================================================
if ($action === 'get_cdebt_payments') {
    requireAuth();
    try {
        $entryId = $_GET['entry_id'] ?? '';
        $stmt = $db->prepare("SELECT * FROM `erbil_contraction_debt_payments` WHERE entry_id=? ORDER BY payment_date DESC");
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
if ($action === 'save_cdebt_payment') {
    requireRole(['admin', 'editor']);
    try {
        $d      = json_decode(file_get_contents('php://input'), true);
        $exRate = (float)($d['exchange_rate'] ?? $defRate);
        $amount = (float)($d['amount'] ?? 0);
        $cur    = $d['currency'] ?? 'IQD';
        $amtIqd = $cur === 'IQD' ? $amount : $amount * $exRate;
        $amtUsd = $exRate > 0 ? $amtIqd / $exRate : 0;

        $db->prepare("INSERT INTO `erbil_contraction_debt_payments`
            (id, entry_id, payment_date, amount, currency, exchange_rate, amount_iqd, amount_usd, invoice, note)
            VALUES (?,?,?,?,?,?,?,?,?,?)")
           ->execute([
               $uid(),
               $d['entry_id']  ?? '',
               $d['date']      ?? '',
               $amount, $cur, $exRate, $amtIqd, $amtUsd,
               trim($d['invoice'] ?? ''),
               trim($d['note']    ?? ''),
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
if ($action === 'update_cdebt_payment') {
    requireRole(['admin', 'editor']);
    try {
        $d      = json_decode(file_get_contents('php://input'), true);
        $exRate = (float)($d['exchange_rate'] ?? $defRate);
        $amount = (float)($d['amount'] ?? 0);
        $cur    = $d['currency'] ?? 'IQD';
        $amtIqd = $cur === 'IQD' ? $amount : $amount * $exRate;
        $amtUsd = $exRate > 0 ? $amtIqd / $exRate : 0;

        $db->prepare("UPDATE `erbil_contraction_debt_payments`
            SET payment_date=?, amount=?, currency=?, exchange_rate=?, amount_iqd=?, amount_usd=?, invoice=?, note=?
            WHERE id=?")
           ->execute([
               $d['date'] ?? '', $amount, $cur, $exRate, $amtIqd, $amtUsd,
               trim($d['invoice'] ?? ''),
               trim($d['note']    ?? ''),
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
if ($action === 'delete_cdebt_payment') {
    requireRole(['admin', 'editor']);
    try {
        $id = $_GET['id'] ?? '';
        $db->prepare("DELETE FROM `erbil_contraction_debt_payments` WHERE id=?")->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (Exception $ex) {
        echo json_encode(['error' => $ex->getMessage()]);
    }
    exit;
}

header('Content-Type: application/json');
echo json_encode(['error' => 'Unknown contraction debt action']);
