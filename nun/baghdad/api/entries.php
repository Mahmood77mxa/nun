<?php
// ============================================================
//  baghdad/api/entries.php — CRUD against baghdad_* tables
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action      = $_GET['action'] ?? '';
// Map frontend table param to baghdad-specific tables
$tableParam  = $_GET['table'] ?? 'transport';
$targetTable = match($tableParam) {
    'stone'    => 'baghdad_stone',
    'cemet'    => 'baghdad_cemet',
    'gasoline' => 'baghdad_gasoline_simple',
    default    => 'baghdad_transport',
};
$isGasoline = ($targetTable === 'baghdad_gasoline_simple');

try {
    // ---- Save Entry ----
    if ($action === 'save_entry' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);

        // Gasoline simple — different fields
        if ($isGasoline) {
            $db->prepare("INSERT INTO `$targetTable` (id, entry_date, name, plate_no, litter, invoice, note) VALUES (?,?,?,?,?,?,?)")
               ->execute([$data['id'], $data['date'], $data['name'] ?? '', $data['plate_no'] ?? '',
                          (float)($data['litter'] ?? 0), $data['invoice'] ?? '', $data['note'] ?? '']);
            echo json_encode(['success' => true]);
            exit;
        }

        $checkStmt = $db->prepare("SELECT COUNT(*) FROM `$targetTable` WHERE invoice = ? AND entry_date = ? AND name = ?");
        $checkStmt->execute([$data['invoice'], $data['date'], $data['name']]);
        if ($checkStmt->fetchColumn() > 0) {
            echo json_encode(['error' => 'Invoice "' . $data['invoice'] . '" already exists on ' . $data['date'] . ' for ' . $data['name'] . '.']);
            exit;
        }

        $db->prepare("INSERT INTO `$targetTable`
            (id, entry_date, name, price, quantity, total, currency, exchange_rate, transporter_name, plate_no, location, company, invoice, transporter_price, note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
           ->execute([
               $data['id'], $data['date'], $data['name'],
               $data['price'], $data['quantity'], $data['total'],
               $data['currency']      ?? 'USD',
               $data['exchange_rate'] ?? 1480,
               $data['transporter_name'], $data['plate_no'], $data['location'],
               $data['company'], $data['invoice'],
               $data['transporter_price'] ?? 0,
               $data['note'] ?? null
           ]);

        $db->prepare("INSERT IGNORE INTO baghdad_saved_names (name) VALUES (?)")->execute([$data['name']]);

        // ---- Sync to Debt Ledger (Baghdad — Auto) ----
        error_log("DEBT_SYNC: send_to_debt=" . var_export($data['send_to_debt'] ?? null, true) . " company=" . ($data['company'] ?? '') . " name=" . ($data['name'] ?? ''));
        if ($targetTable !== 'baghdad_cemet' && !empty($data['send_to_debt']) && (!empty($data['company']) || !empty($data['name']))) {
            $debtPercent = floatval($data['debt_percentage'] ?? 100);
            $totalAmount = floatval($data['total']);
            $savePercent = 100 - $debtPercent;
            
            $saveAmount    = ($totalAmount * $savePercent) / 100;
            $payableAmount = ($totalAmount * $debtPercent) / 100;
            
            $ledgerId = 'LDG-' . substr(time(), -6) . rand(10, 99);
            $ledgerName = !empty($data['company']) ? $data['company'] : $data['name'];
            $db->prepare("INSERT IGNORE INTO baghdad_saved_names (name) VALUES (?)")->execute([$ledgerName]);
            $entryNote = !empty($data['note']) ? " (" . $data['note'] . ")" : "";
            $status = !empty($data['debt_status']) ? $data['debt_status'] : 'unpaid';

            $stmtLedger = $db->prepare("INSERT INTO `baghdad_financial_ledger`
                (id, entry_date, name, record_type, amount, currency, exchange_rate, note, invoice, total_amount, save_percentage, save_amount, payable_amount, payment_status, upfront_payment)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            
            $stmtLedger->execute([
                $ledgerId,
                $data['date'],
                $ledgerName,
                'debt',
                $payableAmount,
                $data['currency']      ?? 'USD',
                $data['exchange_rate'] ?? 1480,
                "From " . ($targetTable === 'baghdad_stone' ? 'Stone' : 'Transport') . $entryNote,
                $data['invoice'],
                $totalAmount,
                $savePercent,
                $saveAmount,
                $payableAmount,
                $status,
                0
            ]);
            error_log("DEBT_SYNC: SUCCESS — inserted ledger entry {$ledgerId} for {$ledgerName}, payable: {$payableAmount}");
        } else {
            error_log("DEBT_SYNC: SKIPPED — condition not met");
        }

        echo json_encode(['success' => true]);
        exit;
    }

    // ---- Update Entry ----
    if ($action === 'update_entry') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['id'])) { echo json_encode(['error' => 'Invalid data']); exit; }

        if ($isGasoline) {
            $db->prepare("UPDATE `$targetTable` SET entry_date=?, name=?, plate_no=?, litter=?, invoice=?, note=? WHERE id=?")
               ->execute([$data['date'], $data['name'] ?? '', $data['plate_no'] ?? '',
                          (float)($data['litter'] ?? 0), $data['invoice'] ?? '', $data['note'] ?? '', $data['id']]);
            echo json_encode(['success' => true]);
            exit;
        }

        $checkStmt = $db->prepare("SELECT COUNT(*) FROM `$targetTable` WHERE invoice = ? AND entry_date = ? AND name = ? AND id != ?");
        $checkStmt->execute([$data['invoice'], $data['date'], $data['name'], $data['id']]);
        if ($checkStmt->fetchColumn() > 0) {
            echo json_encode(['error' => 'Invoice "' . $data['invoice'] . '" already exists on ' . $data['date'] . ' for ' . $data['name'] . '.']);
            exit;
        }

        $db->prepare("UPDATE `$targetTable`
            SET entry_date=?, name=?, price=?, quantity=?, total=?, currency=?, exchange_rate=?,
                transporter_name=?, plate_no=?, location=?, company=?, invoice=?, transporter_price=?, note=?
            WHERE id=?")
           ->execute([
               $data['date'], $data['name'],
               $data['price'], $data['quantity'], $data['total'],
               $data['currency']      ?? 'USD',
               $data['exchange_rate'] ?? 1480,
               $data['transporter_name'], $data['plate_no'], $data['location'],
               $data['company'], $data['invoice'],
               $data['transporter_price'] ?? 0,
               $data['note'] ?? null,
               $data['id']
           ]);

        $db->prepare("INSERT IGNORE INTO baghdad_saved_names (name) VALUES (?)")->execute([$data['name']]);
        echo json_encode(['success' => true]);
        exit;
    }

    // ---- Delete Entry ----
    if ($action === 'delete_entry') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['id'])) { echo json_encode(['error' => 'Invalid ID']); exit; }
        $db->prepare("DELETE FROM `$targetTable` WHERE id = ?")->execute([$data['id']]);
        echo json_encode(['success' => true]);
        exit;
    }

    // ---- Get Data ----
    if ($action === 'get_data') {
        requireAuth();
        $entries = $db->query("SELECT * FROM `$targetTable` ORDER BY entry_date DESC, id DESC")->fetchAll(PDO::FETCH_ASSOC);
        // Gasoline uses entry names as savedNames (not the shared baghdad_saved_names table)
        $names = $isGasoline
            ? array_unique(array_column($entries, 'name'))
            : array_column($db->query("SELECT name FROM baghdad_saved_names")->fetchAll(PDO::FETCH_ASSOC), 'name');
        echo json_encode(['success' => true, 'entries' => $entries, 'names' => $names]);
        exit;
    }

    // ---- Clear Data ----
    if ($action === 'clear_data') {
        requireRole(['admin']);
        $db->exec("DELETE FROM `$targetTable`");
        echo json_encode(['success' => true]);
        exit;
    }

    // ---- Export CSV ----
    if ($action === 'export_csv') {
        if (!isLoggedIn()) { die('Unauthorized'); }
        $entries = $db->query("SELECT * FROM `$targetTable` ORDER BY entry_date DESC, id DESC")->fetchAll(PDO::FETCH_ASSOC);
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename=baghdad_report_' . date('Y-m-d') . '.csv');
        $out = fopen('php://output', 'w');
        if (count($entries) > 0) fputcsv($out, array_keys($entries[0]));
        foreach ($entries as $row) fputcsv($out, $row);
        fclose($out);
        exit;
    }

    echo json_encode(['error' => 'Invalid entries action']);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
