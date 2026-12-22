<?php
// ============================================================
//  api/entries.php — CRUD: save, update, delete, get, clear, export
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action      = $_GET['action'] ?? '';
$tableParam  = $_GET['table'] ?? 'transport';
if ($tableParam === 'stone') {
    $targetTable = 'crushed_stone_entries';
} elseif ($tableParam === 'gasoline') {
    $targetTable = 'gasoline_entries';
} elseif ($tableParam === 'additives') {
    $targetTable = 'additives_entries';
} elseif ($tableParam === 'cemet') {
    $targetTable = 'cemet_entries';
} else {
    $targetTable = 'entries';
}

try {
    if ($action === 'save_entry' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);

        // Check if invoice already exists for the same date AND the same name (only if invoice is provided)
        if (!empty($data['invoice'])) {
            $checkStmt = $db->prepare("SELECT COUNT(*) FROM `$targetTable` WHERE invoice = ? AND entry_date = ? AND name = ?");
            $checkStmt->execute([$data['invoice'], $data['date'], $data['name']]);
            if ($checkStmt->fetchColumn() > 0) {
                echo json_encode(['error' => 'Invoice "' . $data['invoice'] . '" already exists on ' . $data['date'] . ' for ' . $data['name'] . '.']);
                exit;
            }
        }

        if ($targetTable === 'gasoline_entries') {
            $stmt = $db->prepare("INSERT INTO `$targetTable`
                (id, entry_date, name, plate_no, litter, invoice, note)
                VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $data['id'], $data['date'], $data['name'],
                $data['plate_no'], $data['litter'], $data['invoice'],
                $data['note'] ?? null
            ]);
        } else {
            $stmt = $db->prepare("INSERT INTO `$targetTable`
                (id, entry_date, name, price, quantity, total, currency, exchange_rate, transporter_name, plate_no, location, company, invoice, transporter_price, note)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $data['id'], $data['date'], $data['name'],
                $data['price'], $data['quantity'], $data['total'],
                $data['currency']      ?? 'USD',
                $data['exchange_rate'] ?? 1480,
                $data['transporter_name'], $data['plate_no'], $data['location'],
                $data['company'], $data['invoice'],
                $data['transporter_price'] ?? 0,
                $data['note'] ?? null
            ]);
        }

        $stmtName = $db->prepare("INSERT IGNORE INTO saved_names (name) VALUES (?)");
        $stmtName->execute([$data['name']]);
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'update_entry') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['id'])) {
            echo json_encode(['error' => 'Invalid data for update']);
            exit;
        }

        // Check if invoice already exists for the same date AND same name (excluding the current entry and empty invoices)
        if (!empty($data['invoice'])) {
            $checkStmt = $db->prepare("SELECT COUNT(*) FROM `$targetTable` WHERE invoice = ? AND entry_date = ? AND name = ? AND id != ?");
            $checkStmt->execute([$data['invoice'], $data['date'], $data['name'], $data['id']]);
            if ($checkStmt->fetchColumn() > 0) {
                echo json_encode(['error' => 'Invoice "' . $data['invoice'] . '" already exists on ' . $data['date'] . ' for ' . $data['name'] . '.']);
                exit;
            }
        }

        if ($targetTable === 'gasoline_entries') {
            $stmt = $db->prepare("UPDATE `$targetTable`
                SET entry_date=?, name=?, plate_no=?, litter=?, invoice=?, note=?
                WHERE id=?");
            $stmt->execute([
                $data['date'], $data['name'],
                $data['plate_no'], $data['litter'], $data['invoice'], $data['note'] ?? null,
                $data['id']
            ]);
        } else {
            $stmt = $db->prepare("UPDATE `$targetTable`
                SET entry_date=?, name=?, price=?, quantity=?, total=?, currency=?, exchange_rate=?,
                    transporter_name=?, plate_no=?, location=?, company=?, invoice=?, transporter_price=?, note=?
                WHERE id=?");
            $stmt->execute([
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
        }

        $stmtName = $db->prepare("INSERT IGNORE INTO saved_names (name) VALUES (?)");
        $stmtName->execute([$data['name']]);
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'delete_entry') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['id'])) {
            echo json_encode(['error' => 'Invalid ID']);
            exit;
        }
        $stmt = $db->prepare("DELETE FROM `$targetTable` WHERE id = ?");
        $stmt->execute([$data['id']]);
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'get_data') {
        requireAuth();
        $stmt    = $db->query("SELECT * FROM `$targetTable` ORDER BY entry_date DESC, id DESC");
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $stmtNames = $db->query("SELECT name FROM saved_names");
        $names     = array_column($stmtNames->fetchAll(PDO::FETCH_ASSOC), 'name');

        echo json_encode(['success' => true, 'entries' => $entries, 'names' => $names]);
        exit;
    }

    if ($action === 'clear_data') {
        requireRole(['admin']);
        $db->exec("DELETE FROM `$targetTable`");
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'export_csv') {
        if (!isLoggedIn()) { die('Unauthorized'); }

        $stmt    = $db->query("SELECT * FROM `$targetTable` ORDER BY entry_date DESC, id DESC");
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename=logistics_report_' . date('Y-m-d') . '.csv');

        $output = fopen('php://output', 'w');
        if (count($entries) > 0) fputcsv($output, array_keys($entries[0]));
        foreach ($entries as $row) fputcsv($output, $row);
        fclose($output);
        exit;
    }

    echo json_encode(['error' => 'Invalid entries action']);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
