<?php
// ============================================================
//  api/config.php — Shared DB connection & auth helpers
// ============================================================

// ---- Secure session configuration ----
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => !empty($_SERVER['HTTPS']),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();
}

// ---- Security headers ----
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('X-XSS-Protection: 1; mode=block');
header('Referrer-Policy: strict-origin-when-cross-origin');

// ---- CSRF validation for all state-changing POST requests ----
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $__action = $_GET['action'] ?? '';
    if ($__action !== 'login') {
        $__token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (empty($__token) || empty($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $__token)) {
            header('Content-Type: application/json');
            http_response_code(403);
            echo json_encode(['error' => 'Invalid security token. Please refresh the page.']);
            exit;
        }
    }
}

$host   = '127.0.0.1';
$dbName = 'logistics_db';
$user   = 'root';
$pass   = '';

try {
    $db = new PDO("mysql:host=$host;dbname=$dbName;charset=utf8mb4", $user, $pass);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $db->exec("CREATE TABLE IF NOT EXISTS `entries` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_date` varchar(50) DEFAULT NULL,
        `name` varchar(255) DEFAULT NULL,
        `price` decimal(10,2) DEFAULT 0.00,
        `quantity` decimal(10,2) DEFAULT 0.00,
        `total` decimal(12,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'USD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `transporter_name` varchar(255) DEFAULT NULL,
        `plate_no` varchar(50) DEFAULT NULL,
        `location` varchar(255) DEFAULT NULL,
        `company` varchar(255) DEFAULT NULL,
        `invoice` varchar(100) DEFAULT NULL,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `crushed_stone_entries` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_date` varchar(50) DEFAULT NULL,
        `name` varchar(255) DEFAULT NULL,
        `price` decimal(10,2) DEFAULT 0.00,
        `quantity` decimal(10,2) DEFAULT 0.00,
        `total` decimal(12,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'USD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `transporter_name` varchar(255) DEFAULT NULL,
        `plate_no` varchar(50) DEFAULT NULL,
        `location` varchar(255) DEFAULT NULL,
        `company` varchar(255) DEFAULT NULL,
        `invoice` varchar(100) DEFAULT NULL,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `additives_entries` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_date` varchar(50) DEFAULT NULL,
        `name` varchar(255) DEFAULT NULL,
        `price` decimal(10,2) DEFAULT 0.00,
        `quantity` decimal(10,2) DEFAULT 0.00,
        `total` decimal(12,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'USD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `transporter_name` varchar(255) DEFAULT NULL,
        `plate_no` varchar(50) DEFAULT NULL,
        `location` varchar(255) DEFAULT NULL,
        `company` varchar(255) DEFAULT NULL,
        `invoice` varchar(100) DEFAULT NULL,
        `transporter_price` decimal(10,2) DEFAULT 0.00,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `cemet_entries` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_date` varchar(50) DEFAULT NULL,
        `name` varchar(255) DEFAULT NULL,
        `price` decimal(10,2) DEFAULT 0.00,
        `quantity` decimal(10,2) DEFAULT 0.00,
        `total` decimal(12,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'USD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `transporter_name` varchar(255) DEFAULT NULL,
        `plate_no` varchar(50) DEFAULT NULL,
        `location` varchar(255) DEFAULT NULL,
        `company` varchar(255) DEFAULT NULL,
        `invoice` varchar(100) DEFAULT NULL,
        `transporter_price` decimal(10,2) DEFAULT 0.00,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `transport_payments` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_id` varchar(50) NOT NULL,
        `payment_date` varchar(20) DEFAULT NULL,
        `amount` decimal(14,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `invoice` varchar(100) DEFAULT NULL,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `additives_payments` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_id` varchar(50) NOT NULL,
        `payment_date` varchar(20) DEFAULT NULL,
        `amount` decimal(14,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `invoice` varchar(100) DEFAULT NULL,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `cemet_payments` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_id` varchar(50) NOT NULL,
        `payment_date` varchar(20) DEFAULT NULL,
        `amount` decimal(14,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `invoice` varchar(100) DEFAULT NULL,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `stone_payments` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_id` varchar(50) NOT NULL,
        `payment_date` varchar(20) DEFAULT NULL,
        `amount` decimal(14,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `invoice` varchar(100) DEFAULT NULL,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `gasoline_entries` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_date` varchar(50) DEFAULT NULL,
        `name` varchar(255) DEFAULT NULL,
        `plate_no` varchar(50) DEFAULT NULL,
        `litter` decimal(10,2) DEFAULT 0.00,
        `invoice` varchar(100) DEFAULT NULL,
        `note` text DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `saved_names` (
        `name` varchar(255) NOT NULL PRIMARY KEY
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `users` (
        `id` int(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
        `username` varchar(255) NOT NULL UNIQUE,
        `password_hash` varchar(255) NOT NULL,
        `password_plain` varchar(255) DEFAULT NULL,
        `role` ENUM('admin','editor','viewer') NOT NULL DEFAULT 'viewer'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    try { $db->exec("ALTER TABLE `users` ADD COLUMN `password_plain` varchar(255) DEFAULT NULL AFTER `password_hash`"); } catch (PDOException $e) {}

    $db->exec("CREATE TABLE IF NOT EXISTS `financial_ledger` (
        `id` varchar(50) NOT NULL PRIMARY KEY,
        `entry_date` varchar(50) DEFAULT NULL,
        `name` varchar(255) DEFAULT NULL,
        `record_type` ENUM('debt','settlement') NOT NULL,
        `amount` decimal(12,2) DEFAULT 0.00,
        `currency` varchar(3) NOT NULL DEFAULT 'USD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `note` TEXT DEFAULT NULL,
        `invoice` varchar(100) DEFAULT NULL,
        `total_amount` decimal(12,2) DEFAULT 0.00,
        `save_percentage` decimal(5,2) DEFAULT 0.00,
        `save_amount` decimal(12,2) DEFAULT 0.00,
        `payable_amount` decimal(12,2) DEFAULT 0.00,
        `payment_status` ENUM('unpaid','partial','paid') DEFAULT 'unpaid',
        `upfront_payment` decimal(12,2) DEFAULT 0.00
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $stmtUser = $db->query("SELECT COUNT(*) FROM users");
    if ($stmtUser->fetchColumn() == 0) {
        $hash = password_hash('admin123', PASSWORD_BCRYPT);
        $db->prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')")
           ->execute(['admin', $hash]);
    }


    // Add currency + exchange_rate columns to existing tables if missing (safe migration)
    foreach (['entries', 'crushed_stone_entries', 'cemet_entries'] as $tbl) {
        try {
            $db->exec("ALTER TABLE `$tbl` ADD COLUMN `currency` varchar(3) NOT NULL DEFAULT 'USD' AFTER `total`");
        } catch (PDOException $e) { /* already exists */ }
        try {
            $db->exec("ALTER TABLE `$tbl` ADD COLUMN `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000 AFTER `currency`");
        } catch (PDOException $e) { /* already exists */ }
        try {
            $db->exec("ALTER TABLE `$tbl` ADD COLUMN `transporter_price` decimal(10,2) DEFAULT 0.00 AFTER `transporter_name`");
        } catch (PDOException $e) { /* already exists */ }
        try {
            $db->exec("ALTER TABLE `$tbl` ADD COLUMN `note` text DEFAULT NULL");
        } catch (PDOException $e) { /* already exists */ }
    }

    // ---- Erbil Gasoline Accounting ----
    $db->exec("CREATE TABLE IF NOT EXISTS `erbil_gasoline` (
        `id`               varchar(50)   NOT NULL PRIMARY KEY,
        `entry_date`       varchar(50)   DEFAULT NULL,
        `location`         varchar(255)  DEFAULT NULL,
        `liter`            decimal(14,4) DEFAULT 0.0000,
        `capacity`         decimal(14,4) DEFAULT 0.0000,
        `m_per_barrel`     decimal(14,4) DEFAULT 0.0000,
        `price_per_barrel` decimal(14,2) DEFAULT 0.00,
        `price_per_liter`  decimal(16,6) DEFAULT 0.000000,
        `total`            decimal(16,2) DEFAULT 0.00,
        `currency`         varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate`    decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `note`             text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `erbil_gasoline_payments` (
        `id`            varchar(50)   NOT NULL PRIMARY KEY,
        `entry_id`      varchar(50)   NOT NULL,
        `payment_date`  varchar(20)   DEFAULT NULL,
        `amount`        decimal(14,2) DEFAULT 0.00,
        `currency`      varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `invoice`       varchar(100)  DEFAULT NULL,
        `note`          text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    try { $db->exec("ALTER TABLE `erbil_gasoline` ADD COLUMN `invoice` varchar(100) DEFAULT NULL AFTER `note`"); } catch (PDOException $e) {}
    try { $db->exec("ALTER TABLE `erbil_gasoline_payments` ADD COLUMN `invoice` varchar(100) DEFAULT NULL AFTER `exchange_rate`"); } catch (PDOException $e) {}
    try { $db->exec("ALTER TABLE `erbil_gasoline` ADD COLUMN `site_location` varchar(255) DEFAULT NULL AFTER `location`"); } catch (PDOException $e) {}

    // ---- Gasoline Companies (financial files) ----
    $db->exec("CREATE TABLE IF NOT EXISTS `erbil_gasoline_companies` (
        `id`               varchar(50)   NOT NULL PRIMARY KEY,
        `name`             varchar(255)  NOT NULL,
        `phone`            varchar(100)  DEFAULT '',
        `opening_balance`  decimal(15,2) DEFAULT 0.00,
        `opening_currency` varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate`    decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `note`             text          DEFAULT NULL,
        `created_at`       timestamp     DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // ---- Material Companies (supplier financial files) ----
    foreach (['stone', 'additives', 'cemet', 'transport'] as $matMod) {
        $db->exec("CREATE TABLE IF NOT EXISTS `{$matMod}_companies` (
            `id`               varchar(50)   NOT NULL PRIMARY KEY,
            `name`             varchar(255)  NOT NULL,
            `phone`            varchar(100)  DEFAULT '',
            `opening_balance`  decimal(15,2) DEFAULT 0.00,
            `opening_currency` varchar(3)    NOT NULL DEFAULT 'IQD',
            `exchange_rate`    decimal(12,4) NOT NULL DEFAULT 1480.0000,
            `note`             text          DEFAULT NULL,
            `created_at`       timestamp     DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    }

    // ---- Contraction Debt Module ----
    $db->exec("CREATE TABLE IF NOT EXISTS `erbil_contraction_debt_companies` (
        `id`         varchar(50)  NOT NULL PRIMARY KEY,
        `name`       varchar(255) NOT NULL,
        `phone`      varchar(100) DEFAULT '',
        `note`       text         DEFAULT NULL,
        `created_at` timestamp    DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `erbil_contraction_debt_entries` (
        `id`                      varchar(50)   NOT NULL PRIMARY KEY,
        `company_id`              varchar(50)   NOT NULL,
        `entry_date`              varchar(50)   DEFAULT NULL,
        `description`             varchar(500)  DEFAULT NULL,
        `amount`                  decimal(15,2) NOT NULL DEFAULT 0.00,
        `currency`                varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate`           decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `monthly_contract_amount` decimal(15,2) DEFAULT NULL,
        `invoice`                 varchar(100)  DEFAULT NULL,
        `note`                    text          DEFAULT NULL,
        `created_at`              timestamp     DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    try { $db->exec("ALTER TABLE `erbil_contraction_debt_entries` ADD COLUMN `monthly_contract_amount` decimal(15,2) DEFAULT NULL AFTER `exchange_rate`"); } catch (PDOException $e) {}

    $db->exec("CREATE TABLE IF NOT EXISTS `erbil_contraction_debt_payments` (
        `id`            varchar(50)   NOT NULL PRIMARY KEY,
        `entry_id`      varchar(50)   NOT NULL,
        `payment_date`  varchar(20)   DEFAULT NULL,
        `amount`        decimal(15,2) NOT NULL DEFAULT 0.00,
        `currency`      varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `amount_iqd`    decimal(15,2) DEFAULT 0.00,
        `amount_usd`    decimal(15,4) DEFAULT 0.00,
        `invoice`       varchar(100)  DEFAULT NULL,
        `note`          text          DEFAULT NULL,
        `created_at`    timestamp     DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // Ledger migrations
    try {
        $db->exec("ALTER TABLE `financial_ledger` 
            ADD COLUMN `total_amount` decimal(12,2) DEFAULT 0.00 AFTER `invoice`,
            ADD COLUMN `save_percentage` decimal(5,2) DEFAULT 0.00 AFTER `total_amount`,
            ADD COLUMN `save_amount` decimal(12,2) DEFAULT 0.00 AFTER `save_percentage`,
            ADD COLUMN `payable_amount` decimal(12,2) DEFAULT 0.00 AFTER `save_amount`,
            ADD COLUMN `payment_status` ENUM('unpaid','partial','paid') DEFAULT 'unpaid' AFTER `payable_amount`,
            ADD COLUMN `upfront_payment` decimal(12,2) DEFAULT 0.00 AFTER `payment_status`");
    } catch (PDOException $e) { /* already exists */ }

} catch (PDOException $e) {
    header('Content-Type: application/json');
    echo json_encode(['error' => 'MySQL Connection failed: ' . $e->getMessage()]);
    exit;
}

// ---- Auth helpers ----
function getRole()    { return $_SESSION['role']    ?? null; }
function isLoggedIn() { return isset($_SESSION['user_id']); }
function requireAuth() {
    if (!isLoggedIn()) {
        echo json_encode(['error' => 'Unauthorized']);
        exit;
    }
}
function requireRole(array $roles) {
    requireAuth();
    if (!in_array(getRole(), $roles)) {
        echo json_encode(['error' => 'Forbidden: You do not have permission.']);
        exit;
    }
}

// ---- CSRF helpers ----
function generateCsrfToken(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}


