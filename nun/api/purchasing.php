<?php
// ============================================================
//  api/purchasing.php — Purchasing / Supplier Debt Module
//  Handles material purchasing contracts (like Cement):
//    - Contract setup (supplier company, monthly amount, save %)
//    - Monthly entries (month cost, pay 70% upfront, save 30% debt)
//    - Savings settlement when purchasing completes
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';

// ---- Ensure tables exist ----
try {
    // Contracts table
    $db->exec("CREATE TABLE IF NOT EXISTS `purchasing_contracts` (
        `id`             varchar(50)  NOT NULL PRIMARY KEY,
        `created_at`     varchar(50)  DEFAULT NULL,
        `company_name`   varchar(255) DEFAULT NULL,
        `project_name`   varchar(255) DEFAULT NULL,
        `monthly_amount` decimal(14,2) DEFAULT 0.00,
        `currency`       varchar(3)   NOT NULL DEFAULT 'USD',
        `exchange_rate`  decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `save_pct`       decimal(5,2)  DEFAULT 30.00,
        `payable_pct`    decimal(5,2)  DEFAULT 70.00,
        `start_date`     varchar(20)  DEFAULT NULL,
        `status`         ENUM('active','completed') NOT NULL DEFAULT 'active',
        `note`           text         DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // Monthly entries table
    $db->exec("CREATE TABLE IF NOT EXISTS `purchasing_months` (
        `id`              varchar(50)  NOT NULL PRIMARY KEY,
        `contract_id`     varchar(50)  NOT NULL,
        `entry_date`      varchar(50)  DEFAULT NULL,
        `month_label`     varchar(50)  DEFAULT NULL,
        `monthly_amount`  decimal(14,2) DEFAULT 0.00,
        `save_pct`        decimal(5,2)  DEFAULT 30.00,
        `save_amount`     decimal(14,2) DEFAULT 0.00,
        `payable_pct`     decimal(5,2)  DEFAULT 70.00,
        `payable_amount`  decimal(14,2) DEFAULT 0.00,
        `currency`        varchar(3)   NOT NULL DEFAULT 'USD',
        `exchange_rate`   decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `note`            text         DEFAULT NULL,
        `savings_paid`    TINYINT(1)   DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

} catch (PDOException $e) {
    echo json_encode(['error' => 'Table init failed: ' . $e->getMessage()]);
    exit;
}

// ============================================================
//  CONTRACTS
// ============================================================
if ($action === 'get_purchasing_contracts') {
    requireAuth();
    try {
        $stmt = $db->query("SELECT * FROM `purchasing_contracts` ORDER BY created_at DESC");
        $contracts = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // For each contract, attach month summary
        foreach ($contracts as &$c) {
            $s = $db->prepare("SELECT
                COUNT(*) as total_months,
                SUM(monthly_amount) as total_billed,
                SUM(save_amount) as total_saved,
                SUM(payable_amount) as total_payable
                FROM purchasing_months WHERE contract_id = ?");
            $s->execute([$c['id']]);
            $c['summary'] = $s->fetch(PDO::FETCH_ASSOC);
        }

        echo json_encode(['success' => true, 'contracts' => $contracts]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'save_purchasing_contract' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);

    if (empty($data['id']) || empty($data['company_name'])) {
        echo json_encode(['error' => 'Missing required fields']);
        exit;
    }

    try {
        $stmt = $db->prepare("INSERT INTO `purchasing_contracts`
            (id, created_at, company_name, project_name, monthly_amount, currency, exchange_rate, save_pct, payable_pct, start_date, status, note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $data['id'],
            $data['created_at'] ?? date('Y-m-d'),
            $data['company_name'],
            $data['project_name'] ?? '',
            $data['monthly_amount'] ?? 0,
            $data['currency'] ?? 'USD',
            $data['exchange_rate'] ?? 1480,
            $data['save_pct'] ?? 30,
            $data['payable_pct'] ?? 70,
            $data['start_date'] ?? date('Y-m-d'),
            'active',
            $data['note'] ?? null
        ]);

        // Save company to saved_names
        $sn = $db->prepare("INSERT IGNORE INTO saved_names (name) VALUES (?)");
        $sn->execute([$data['company_name']]);

        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'update_purchasing_status' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);

    try {
        $stmt = $db->prepare("UPDATE `purchasing_contracts` SET status = ? WHERE id = ?");
        $stmt->execute([$data['status'], $data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'delete_purchasing_contract' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin']);
    $data = json_decode(file_get_contents('php://input'), true);

    try {
        // Delete associated months first
        $stmt = $db->prepare("DELETE FROM `purchasing_months` WHERE contract_id = ?");
        $stmt->execute([$data['id']]);
        // Delete contract
        $stmt = $db->prepare("DELETE FROM `purchasing_contracts` WHERE id = ?");
        $stmt->execute([$data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

// ============================================================
//  MONTHLY ENTRIES
// ============================================================
if ($action === 'get_purchasing_months') {
    requireAuth();
    $contractId = $_GET['contract_id'] ?? '';
    try {
        $stmt = $db->prepare("SELECT * FROM `purchasing_months` WHERE contract_id = ? ORDER BY entry_date ASC, id ASC");
        $stmt->execute([$contractId]);
        $months = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Totals
        $totals = [
            'total_months'   => count($months),
            'total_billed'   => array_sum(array_column($months, 'monthly_amount')),
            'total_saved'    => array_sum(array_column($months, 'save_amount')),
            'total_payable'  => array_sum(array_column($months, 'payable_amount')),
            'savings_owed'   => 0,
        ];
        foreach ($months as $m) {
            if (!$m['savings_paid']) {
                $totals['savings_owed'] += (float)$m['save_amount'];
            }
        }

        echo json_encode(['success' => true, 'months' => $months, 'totals' => $totals]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'save_purchasing_month' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);

    if (empty($data['id']) || empty($data['contract_id'])) {
        echo json_encode(['error' => 'Missing required fields']);
        exit;
    }

    try {
        $stmt = $db->prepare("INSERT INTO `purchasing_months`
            (id, contract_id, entry_date, month_label, monthly_amount, save_pct, save_amount, payable_pct, payable_amount, currency, exchange_rate, note, savings_paid)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)");
        $stmt->execute([
            $data['id'],
            $data['contract_id'],
            $data['entry_date'] ?? date('Y-m-d'),
            $data['month_label'] ?? '',
            $data['monthly_amount'] ?? 0,
            $data['save_pct'] ?? 30,
            $data['save_amount'] ?? 0,
            $data['payable_pct'] ?? 70,
            $data['payable_amount'] ?? 0,
            $data['currency'] ?? 'USD',
            $data['exchange_rate'] ?? 1480,
            $data['note'] ?? null
        ]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'delete_purchasing_month' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $stmt = $db->prepare("DELETE FROM `purchasing_months` WHERE id = ?");
        $stmt->execute([$data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

// Mark savings_paid = 1 for a single month entry
if ($action === 'settle_purchasing_month' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $db->prepare("UPDATE `purchasing_months` SET savings_paid = 1 WHERE id = ?")->execute([$data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

// Mark savings_paid = 1 for all months of a contract (project completion settlement)
if ($action === 'settle_purchasing_savings' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $stmt = $db->prepare("UPDATE `purchasing_months` SET savings_paid = 1 WHERE contract_id = ? AND savings_paid = 0");
        $stmt->execute([$data['contract_id']]);

        // Also mark contract completed
        $stmt2 = $db->prepare("UPDATE `purchasing_contracts` SET status = 'completed' WHERE id = ?");
        $stmt2->execute([$data['contract_id']]);

        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

echo json_encode(['error' => 'Invalid purchasing action: ' . htmlspecialchars($action)]);
