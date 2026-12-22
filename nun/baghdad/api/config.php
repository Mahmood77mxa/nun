<?php
// ============================================================
//  baghdad/api/config.php — DB connection & baghdad_* tables
// ============================================================

// ---- Secure session configuration ----
if (session_status() === PHP_SESSION_NONE) {
    session_name('baghdad_sess');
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
        if (empty($__token) || empty($_SESSION['bgd_csrf_token']) || !hash_equals($_SESSION['bgd_csrf_token'], $__token)) {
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

    // ---- Baghdad Transport ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_transport` (
        `id`               varchar(50)   NOT NULL PRIMARY KEY,
        `entry_date`       varchar(50)   DEFAULT NULL,
        `name`             varchar(255)  DEFAULT NULL,
        `price`            decimal(10,2) DEFAULT 0.00,
        `quantity`         decimal(10,2) DEFAULT 0.00,
        `total`            decimal(12,2) DEFAULT 0.00,
        `currency`         varchar(3)    NOT NULL DEFAULT 'USD',
        `exchange_rate`    decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `transporter_name` varchar(255)  DEFAULT NULL,
        `plate_no`         varchar(50)   DEFAULT NULL,
        `location`         varchar(255)  DEFAULT NULL,
        `company`          varchar(255)  DEFAULT NULL,
        `invoice`          varchar(100)  DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // ---- Baghdad Crushed Stone ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_stone` (
        `id`               varchar(50)   NOT NULL PRIMARY KEY,
        `entry_date`       varchar(50)   DEFAULT NULL,
        `name`             varchar(255)  DEFAULT NULL,
        `price`            decimal(10,2) DEFAULT 0.00,
        `quantity`         decimal(10,2) DEFAULT 0.00,
        `total`            decimal(12,2) DEFAULT 0.00,
        `currency`         varchar(3)    NOT NULL DEFAULT 'USD',
        `exchange_rate`    decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `transporter_name` varchar(255)  DEFAULT NULL,
        `plate_no`         varchar(50)   DEFAULT NULL,
        `location`         varchar(255)  DEFAULT NULL,
        `company`          varchar(255)  DEFAULT NULL,
        `invoice`          varchar(100)  DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // ---- Baghdad Saved Names ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_saved_names` (
        `name` varchar(255) NOT NULL PRIMARY KEY
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // ---- Baghdad Users ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_users` (
        `id`            int(11)      NOT NULL AUTO_INCREMENT PRIMARY KEY,
        `username`      varchar(255) NOT NULL UNIQUE,
        `password_hash` varchar(255) NOT NULL,
        `password_plain` varchar(255) DEFAULT NULL,
        `role`          ENUM('admin','editor','viewer') NOT NULL DEFAULT 'viewer'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    try { $db->exec("ALTER TABLE `baghdad_users` ADD COLUMN `password_plain` varchar(255) DEFAULT NULL AFTER `password_hash`"); } catch (PDOException $e) {}

    // Seed default admin if no users exist
    $stmtChk = $db->query("SELECT COUNT(*) FROM baghdad_users");
    if ($stmtChk->fetchColumn() == 0) {
        $hash = password_hash('baghdad123', PASSWORD_BCRYPT);
        $db->prepare("INSERT INTO baghdad_users (username, password_hash, role) VALUES (?, ?, 'admin')")
           ->execute(['baghdad_admin', $hash]);
    }


    // Add transporter_price migration
    foreach (['baghdad_transport', 'baghdad_stone'] as $tbl) {
        try {
            $db->exec("ALTER TABLE `$tbl` ADD COLUMN `transporter_price` decimal(10,2) DEFAULT 0.00 AFTER `transporter_name`");
        } catch (PDOException $e) { /* already exists */ }
    }

    // ---- Baghdad Contraction Contracts ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_contraction_contracts` (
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

    // Migrate old contracts table if columns are missing
    foreach ([
        "ALTER TABLE `baghdad_contraction_contracts` ADD COLUMN `we_pay_pct` decimal(5,2) DEFAULT 30.00",
        "ALTER TABLE `baghdad_contraction_contracts` ADD COLUMN `debt_pct`   decimal(5,2) DEFAULT 70.00",
    ] as $sql) { try { $db->exec($sql); } catch (PDOException $e) {} }

    // ---- Baghdad Contraction Deliveries (per concrete pour) ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_contraction_deliveries` (
        `id`           varchar(50)   NOT NULL PRIMARY KEY,
        `contract_id`  varchar(50)   NOT NULL,
        `entry_date`   varchar(20)   DEFAULT NULL,
        `grade`        varchar(50)   DEFAULT NULL,
        `quantity_m3`  decimal(12,3) DEFAULT 0.000,
        `unit_price`   decimal(14,2) DEFAULT 0.00,
        `total_amount` decimal(14,2) DEFAULT 0.00,
        `we_pay_pct`   decimal(5,2)  DEFAULT 30.00,
        `debt_pct`     decimal(5,2)  DEFAULT 70.00,
        `currency`     varchar(3)    NOT NULL DEFAULT 'IQD',
        `note`         text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    foreach ([
        "ALTER TABLE `baghdad_contraction_deliveries` ADD COLUMN `we_pay_pct` decimal(5,2) DEFAULT 30.00",
        "ALTER TABLE `baghdad_contraction_deliveries` ADD COLUMN `debt_pct`   decimal(5,2) DEFAULT 70.00",
    ] as $sql) { try { $db->exec($sql); } catch (PDOException $e) {} }

    // ---- Baghdad Contraction Payments (against the debt) ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_contraction_payments` (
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

    // ---- Baghdad Contraction Monthly Entries (legacy, kept for old data) ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_contraction_months` (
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

    // ---- Baghdad Gasoline Accounting ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_gasoline` (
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

    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_gasoline_payments` (
        `id`            varchar(50)   NOT NULL PRIMARY KEY,
        `entry_id`      varchar(50)   NOT NULL,
        `payment_date`  varchar(20)   DEFAULT NULL,
        `amount`        decimal(14,2) DEFAULT 0.00,
        `currency`      varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `invoice`       varchar(100)  DEFAULT NULL,
        `note`          text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    try { $db->exec("ALTER TABLE `baghdad_gasoline` ADD COLUMN `invoice` varchar(100) DEFAULT NULL AFTER `note`"); } catch (PDOException $e) {}
    try { $db->exec("ALTER TABLE `baghdad_gasoline_payments` ADD COLUMN `invoice` varchar(100) DEFAULT NULL AFTER `exchange_rate`"); } catch (PDOException $e) {}

    // ---- Baghdad Gasoline (simple — plate/name, liters, invoice) ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_gasoline_simple` (
        `id`         varchar(50)   NOT NULL PRIMARY KEY,
        `entry_date` varchar(50)   DEFAULT NULL,
        `name`       varchar(255)  DEFAULT NULL,
        `plate_no`   varchar(50)   DEFAULT NULL,
        `litter`     decimal(10,2) DEFAULT 0.00,
        `invoice`    varchar(100)  DEFAULT NULL,
        `note`       text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // ---- Baghdad Gasoline Companies ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_gasoline_companies` (
        `id`         varchar(50)  NOT NULL PRIMARY KEY,
        `name`       varchar(255) NOT NULL,
        `phone`      varchar(100) DEFAULT NULL,
        `note`       text         DEFAULT NULL,
        `created_at` varchar(50)  DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // ---- Baghdad Cement ----
    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_cemet` (
        `id`               varchar(50)   NOT NULL PRIMARY KEY,
        `entry_date`       varchar(50)   DEFAULT NULL,
        `name`             varchar(255)  DEFAULT NULL,
        `price`            decimal(10,2) DEFAULT 0.00,
        `transporter_price` decimal(10,2) DEFAULT 0.00,
        `quantity`         decimal(10,2) DEFAULT 0.00,
        `total`            decimal(12,2) DEFAULT 0.00,
        `currency`         varchar(3)    NOT NULL DEFAULT 'USD',
        `exchange_rate`    decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `transporter_name` varchar(255)  DEFAULT NULL,
        `plate_no`         varchar(50)   DEFAULT NULL,
        `location`         varchar(255)  DEFAULT NULL,
        `company`          varchar(255)  DEFAULT NULL,
        `invoice`          varchar(100)  DEFAULT NULL,
        `note`             text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $db->exec("CREATE TABLE IF NOT EXISTS `baghdad_cemet_payments` (
        `id`            varchar(50)   NOT NULL PRIMARY KEY,
        `entry_id`      varchar(50)   NOT NULL,
        `payment_date`  varchar(20)   DEFAULT NULL,
        `amount`        decimal(14,2) DEFAULT 0.00,
        `currency`      varchar(3)    NOT NULL DEFAULT 'IQD',
        `exchange_rate` decimal(12,4) NOT NULL DEFAULT 1480.0000,
        `invoice`       varchar(100)  DEFAULT NULL,
        `note`          text          DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

} catch (PDOException $e) {
    header('Content-Type: application/json');
    echo json_encode(['error' => 'DB Connection failed: ' . $e->getMessage()]);
    exit;
}

// ---- Auth helpers (scoped to baghdad_users) ----
function getRole()    { return $_SESSION['bgd_role']    ?? null; }
function isLoggedIn() { return isset($_SESSION['bgd_user_id']); }
function requireAuth() {
    if (!isLoggedIn()) {
        echo json_encode(['error' => 'Unauthorized']);
        exit;
    }
}
function requireRole(array $roles) {
    requireAuth();
    if (!in_array(getRole(), $roles)) {
        echo json_encode(['error' => 'Forbidden']);
        exit;
    }
}

// ---- CSRF helpers ----
function generateCsrfToken(): string {
    if (empty($_SESSION['bgd_csrf_token'])) {
        $_SESSION['bgd_csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['bgd_csrf_token'];
}


