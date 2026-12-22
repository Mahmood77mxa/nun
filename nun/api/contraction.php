<?php
// ============================================================
//  api/contraction.php — Contraction Debt Module (Excel Model)
//  Logic:
//    Contract → many Deliveries (date, grade, m³, price, total)
//    Contract → many Payments (date, amount, type)
//    Debt Portion  = Total Delivered × (debt_pct / 100)
//    Remaining     = Debt Portion − Σ Payments
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';

// ---- Ensure tables exist ----
try {
    // Contracts
    $db->exec("CREATE TABLE IF NOT EXISTS `contraction_contracts` (
        `id`            varchar(50)   NOT NULL PRIMARY KEY,
        `created_at`    varchar(50)   DEFAULT NULL,
        `company_name`  varchar(255)  DEFAULT NULL,
        `project_name`  varchar(255)  DEFAULT NULL,
        `currency`      varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `we_pay_pct`    decimal(5,2)  DEFAULT 30.00,
        `debt_pct`      decimal(5,2)  DEFAULT 70.00,
        `start_date`    varchar(20)   DEFAULT NULL,
        `status`        ENUM('active','completed') NOT NULL DEFAULT 'active',
        `note`          text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // Deliveries (per concrete pour)
    $db->exec("CREATE TABLE IF NOT EXISTS `contraction_deliveries` (
        `id`           varchar(50)   NOT NULL PRIMARY KEY,
        `contract_id`  varchar(50)   NOT NULL,
        `entry_date`   varchar(20)   DEFAULT NULL,
        `grade`        varchar(20)   DEFAULT NULL,
        `quantity_m3`  decimal(12,3) DEFAULT 0.000,
        `unit_price`   decimal(14,2) DEFAULT 0.00,
        `total_amount` decimal(14,2) DEFAULT 0.00,
        `we_pay_pct`   decimal(5,2)  DEFAULT 30.00,
        `debt_pct`     decimal(5,2)  DEFAULT 70.00,
        `currency`     varchar(3)    NOT NULL DEFAULT 'IQD',
        `note`         text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    // Migrate existing deliveries table
    foreach ([
        "ALTER TABLE `contraction_deliveries` ADD COLUMN `we_pay_pct` decimal(5,2) DEFAULT 30.00",
        "ALTER TABLE `contraction_deliveries` ADD COLUMN `debt_pct`   decimal(5,2) DEFAULT 70.00",
    ] as $sql) { try { $db->exec($sql); } catch (PDOException $e) {} }

    // Payments received against the debt
    $db->exec("CREATE TABLE IF NOT EXISTS `contraction_payments` (
        `id`            varchar(50)   NOT NULL PRIMARY KEY,
        `contract_id`   varchar(50)   NOT NULL,
        `entry_date`    varchar(20)   DEFAULT NULL,
        `amount_local`  decimal(14,2) DEFAULT 0.00,
        `currency`      varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) DEFAULT 1480.0000,
        `amount_iqd`    decimal(14,2) DEFAULT 0.00,
        `pay_type`      varchar(50)   DEFAULT 'cash',
        `note`          text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // Legacy months table (keep for backwards compat, do not drop)
    $db->exec("CREATE TABLE IF NOT EXISTS `contraction_months` (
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

// ---- Migrate existing tables: add new columns if missing ----
$migrations = [
    "ALTER TABLE `contraction_contracts` ADD COLUMN `we_pay_pct` decimal(5,2) DEFAULT 30.00",
    "ALTER TABLE `contraction_contracts` ADD COLUMN `debt_pct`   decimal(5,2) DEFAULT 70.00",
];
foreach ($migrations as $sql) {
    try { $db->exec($sql); } catch (PDOException $e) {
        // Column already exists (1060) — safe to ignore
        if ($e->getCode() !== '42S21') {
            // Not a duplicate-column error; silently continue
        }
    }
}

// ============================================================
//  Helper: compute contract totals from DB
// ============================================================
function getContractTotals($db, $contractId) {
    $d = $db->prepare("SELECT
        SUM(quantity_m3)                            as total_m3,
        SUM(total_amount)                           as total_amount,
        SUM(total_amount * debt_pct   / 100)        as debt_portion,
        SUM(total_amount * we_pay_pct / 100)        as pay_portion
        FROM contraction_deliveries WHERE contract_id = ?");
    $d->execute([$contractId]);
    $dRow = $d->fetch(PDO::FETCH_ASSOC);

    $p = $db->prepare("SELECT SUM(amount_iqd) as total_paid FROM contraction_payments WHERE contract_id = ?");
    $p->execute([$contractId]);
    $pRow = $p->fetch(PDO::FETCH_ASSOC);

    $totalAmount  = (float)($dRow['total_amount'] ?? 0);
    $debtPortion  = (float)($dRow['debt_portion'] ?? 0);
    $payPortion   = (float)($dRow['pay_portion']  ?? 0);
    $totalPaid    = (float)($pRow['total_paid']   ?? 0);
    $remaining    = $debtPortion - $totalPaid;

    return [
        'total_m3'       => (float)($dRow['total_m3'] ?? 0),
        'total_amount'   => $totalAmount,
        'debt_portion'   => $debtPortion,
        'pay_portion'    => $payPortion,
        'total_paid'     => $totalPaid,
        'remaining_debt' => $remaining,
        'delivery_count' => 0, // filled below
    ];
}

// ============================================================
//  CONTRACTS
// ============================================================
if ($action === 'get_contracts') {
    requireAuth();
    try {
        $stmt = $db->query("SELECT * FROM `contraction_contracts` ORDER BY created_at DESC");
        $contracts = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($contracts as &$c) {
            $t = getContractTotals($db, $c['id']);
            $cnt = $db->prepare("SELECT COUNT(*) FROM contraction_deliveries WHERE contract_id = ?");
            $cnt->execute([$c['id']]);
            $t['delivery_count'] = (int)$cnt->fetchColumn();
            $c['summary'] = $t;
        }

        echo json_encode(['success' => true, 'contracts' => $contracts]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'save_contract' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);

    if (empty($data['id']) || empty($data['company_name'])) {
        echo json_encode(['error' => 'Missing required fields']);
        exit;
    }

    try {
        $stmt = $db->prepare("INSERT INTO `contraction_contracts`
            (id, created_at, company_name, project_name, currency, exchange_rate, we_pay_pct, debt_pct, start_date, status, note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $data['id'],
            $data['created_at'] ?? date('Y-m-d'),
            $data['company_name'],
            $data['project_name'] ?? '',
            $data['currency'] ?? 'IQD',
            $data['exchange_rate'] ?? 1480,
            $data['we_pay_pct'] ?? 30,
            $data['debt_pct'] ?? 70,
            $data['start_date'] ?? date('Y-m-d'),
            'active',
            $data['note'] ?? null
        ]);

        $sn = $db->prepare("INSERT IGNORE INTO saved_names (name) VALUES (?)");
        $sn->execute([$data['company_name']]);

        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'delete_contract' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $db->prepare("DELETE FROM `contraction_deliveries` WHERE contract_id = ?")->execute([$data['id']]);
        $db->prepare("DELETE FROM `contraction_payments`  WHERE contract_id = ?")->execute([$data['id']]);
        $db->prepare("DELETE FROM `contraction_months`    WHERE contract_id = ?")->execute([$data['id']]);
        $db->prepare("DELETE FROM `contraction_contracts` WHERE id = ?")->execute([$data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'update_contract_status' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $db->prepare("UPDATE `contraction_contracts` SET status = ? WHERE id = ?")->execute([$data['status'], $data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

// ============================================================
//  DELIVERIES
// ============================================================
if ($action === 'get_deliveries') {
    requireAuth();
    $contractId = $_GET['contract_id'] ?? '';
    try {
        $stmt = $db->prepare("SELECT * FROM `contraction_deliveries` WHERE contract_id = ? ORDER BY entry_date ASC, id ASC");
        $stmt->execute([$contractId]);
        $deliveries = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $totals = getContractTotals($db, $contractId);
        $totals['delivery_count'] = count($deliveries);
        echo json_encode(['success' => true, 'deliveries' => $deliveries, 'totals' => $totals]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'save_delivery' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    if (empty($data['id']) || empty($data['contract_id'])) {
        echo json_encode(['error' => 'Missing required fields']); exit;
    }
    try {
        $qty   = (float)($data['quantity_m3'] ?? 0);
        $price = (float)($data['unit_price'] ?? 0);
        $total = $qty * $price;
        $sp = (float)($data['we_pay_pct'] ?? 30);
        $dp = (float)($data['debt_pct']  ?? (100 - $sp));
        $stmt = $db->prepare("INSERT INTO `contraction_deliveries`
            (id, contract_id, entry_date, grade, quantity_m3, unit_price, total_amount, we_pay_pct, debt_pct, currency, note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $data['id'],
            $data['contract_id'],
            $data['entry_date'] ?? date('Y-m-d'),
            $data['grade'] ?? '',
            $qty,
            $price,
            $total,
            $sp,
            $dp,
            $data['currency'] ?? 'IQD',
            $data['note'] ?? null
        ]);
        echo json_encode(['success' => true, 'total_amount' => $total]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'update_delivery' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    if (empty($data['id']) || empty($data['contract_id'])) {
        echo json_encode(['error' => 'Missing required fields']); exit;
    }
    try {
        $find = $db->prepare("SELECT 1 FROM `contraction_deliveries` WHERE id = ? AND contract_id = ?");
        $find->execute([$data['id'], $data['contract_id']]);
        if (!$find->fetchColumn()) {
            echo json_encode(['error' => 'Delivery not found']); exit;
        }
        $qty   = (float)($data['quantity_m3'] ?? 0);
        $price = (float)($data['unit_price'] ?? 0);
        $total = $qty * $price;
        $sp = (float)($data['we_pay_pct'] ?? 30);
        $dp = (float)($data['debt_pct']  ?? (100 - $sp));
        $db->prepare("UPDATE `contraction_deliveries`
            SET entry_date = ?, grade = ?, quantity_m3 = ?, unit_price = ?, total_amount = ?, we_pay_pct = ?, debt_pct = ?, currency = ?, note = ?
            WHERE id = ? AND contract_id = ?")
           ->execute([
               $data['entry_date'] ?? date('Y-m-d'), $data['grade'] ?? '', $qty, $price, $total, $sp, $dp,
               $data['currency'] ?? 'IQD', $data['note'] ?? null, $data['id'], $data['contract_id']
           ]);
        echo json_encode(['success' => true, 'total_amount' => $total]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'delete_delivery' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $db->prepare("DELETE FROM `contraction_deliveries` WHERE id = ?")->execute([$data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

// ============================================================
//  PAYMENTS
// ============================================================
if ($action === 'get_payments') {
    requireAuth();
    $contractId = $_GET['contract_id'] ?? '';
    try {
        $stmt = $db->prepare("SELECT * FROM `contraction_payments` WHERE contract_id = ? ORDER BY entry_date ASC, id ASC");
        $stmt->execute([$contractId]);
        $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['success' => true, 'payments' => $payments]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'save_payment' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    if (empty($data['id']) || empty($data['contract_id'])) {
        echo json_encode(['error' => 'Missing required fields']); exit;
    }
    try {
        $amtLocal = (float)($data['amount_local'] ?? 0);
        $rate     = (float)($data['exchange_rate'] ?? 1);
        $cur      = $data['currency'] ?? 'IQD';
        $amtIqd   = ($cur === 'USD') ? $amtLocal * $rate : $amtLocal;

        $stmt = $db->prepare("INSERT INTO `contraction_payments`
            (id, contract_id, entry_date, amount_local, currency, exchange_rate, amount_iqd, pay_type, note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $data['id'],
            $data['contract_id'],
            $data['entry_date'] ?? date('Y-m-d'),
            $amtLocal,
            $cur,
            $rate,
            $amtIqd,
            $data['pay_type'] ?? 'cash',
            $data['note'] ?? null
        ]);
        echo json_encode(['success' => true, 'amount_iqd' => $amtIqd]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'delete_payment' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $db->prepare("DELETE FROM `contraction_payments` WHERE id = ?")->execute([$data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

// ============================================================
//  Legacy: keep old month actions for any data already saved
// ============================================================
if ($action === 'get_months') {
    requireAuth();
    $contractId = $_GET['contract_id'] ?? '';
    try {
        $stmt = $db->prepare("SELECT * FROM `contraction_months` WHERE contract_id = ? ORDER BY entry_date ASC");
        $stmt->execute([$contractId]);
        $months = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $totals = [
            'total_months'  => count($months),
            'total_billed'  => array_sum(array_column($months, 'monthly_amount')),
            'total_saved'   => array_sum(array_column($months, 'save_amount')),
            'total_payable' => array_sum(array_column($months, 'payable_amount')),
            'savings_owed'  => 0,
        ];
        foreach ($months as $m) {
            if (!$m['savings_paid']) $totals['savings_owed'] += (float)$m['save_amount'];
        }
        echo json_encode(['success' => true, 'months' => $months, 'totals' => $totals]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'save_month' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $stmt = $db->prepare("INSERT INTO `contraction_months`
            (id, contract_id, entry_date, month_label, monthly_amount, save_pct, save_amount, payable_pct, payable_amount, currency, exchange_rate, note, savings_paid)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)");
        $stmt->execute([
            $data['id'], $data['contract_id'], $data['entry_date'] ?? date('Y-m-d'),
            $data['month_label'] ?? '', $data['monthly_amount'] ?? 0,
            $data['save_pct'] ?? 30, $data['save_amount'] ?? 0,
            $data['payable_pct'] ?? 70, $data['payable_amount'] ?? 0,
            $data['currency'] ?? 'IQD', $data['exchange_rate'] ?? 1480, $data['note'] ?? null
        ]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

if ($action === 'delete_month' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $db->prepare("DELETE FROM `contraction_months` WHERE id = ?")->execute([$data['id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) { echo json_encode(['error' => $e->getMessage()]); }
    exit;
}

if ($action === 'settle_savings' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole(['admin', 'editor']);
    $data = json_decode(file_get_contents('php://input'), true);
    try {
        $db->prepare("UPDATE `contraction_months` SET savings_paid = 1 WHERE contract_id = ? AND savings_paid = 0")->execute([$data['contract_id']]);
        $db->prepare("UPDATE `contraction_contracts` SET status = 'completed' WHERE id = ?")->execute([$data['contract_id']]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) { echo json_encode(['error' => $e->getMessage()]); }
    exit;
}

echo json_encode(['error' => 'Invalid contraction action: ' . htmlspecialchars($action)]);
