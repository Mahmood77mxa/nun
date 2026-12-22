-- ============================================================
--  Baghdad Branch — Database Setup
--  Run once to initialise Baghdad tables in logistics_db.
--  Tables are completely separate from the main system.
-- ============================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- Baghdad Transport Entries
CREATE TABLE IF NOT EXISTS `baghdad_transport` (
  `id`               varchar(50)    NOT NULL PRIMARY KEY,
  `entry_date`       varchar(50)    DEFAULT NULL,
  `name`             varchar(255)   DEFAULT NULL,
  `price`            decimal(10,2)  DEFAULT 0.00,
  `quantity`         decimal(10,2)  DEFAULT 0.00,
  `total`            decimal(12,2)  DEFAULT 0.00,
  `currency`         varchar(3)     NOT NULL DEFAULT 'USD',
  `exchange_rate`    decimal(12,4)  NOT NULL DEFAULT 1480.0000,
  `transporter_name` varchar(255)   DEFAULT NULL,
  `plate_no`         varchar(50)    DEFAULT NULL,
  `location`         varchar(255)   DEFAULT NULL,
  `company`          varchar(255)   DEFAULT NULL,
  `invoice`          varchar(100)   DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Baghdad Crushed Stone Entries
CREATE TABLE IF NOT EXISTS `baghdad_stone` (
  `id`               varchar(50)    NOT NULL PRIMARY KEY,
  `entry_date`       varchar(50)    DEFAULT NULL,
  `name`             varchar(255)   DEFAULT NULL,
  `price`            decimal(10,2)  DEFAULT 0.00,
  `quantity`         decimal(10,2)  DEFAULT 0.00,
  `total`            decimal(12,2)  DEFAULT 0.00,
  `currency`         varchar(3)     NOT NULL DEFAULT 'USD',
  `exchange_rate`    decimal(12,4)  NOT NULL DEFAULT 1480.0000,
  `transporter_name` varchar(255)   DEFAULT NULL,
  `plate_no`         varchar(50)    DEFAULT NULL,
  `location`         varchar(255)   DEFAULT NULL,
  `company`          varchar(255)   DEFAULT NULL,
  `invoice`          varchar(100)   DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Baghdad Saved Names (autocomplete)
CREATE TABLE IF NOT EXISTS `baghdad_saved_names` (
  `name` varchar(255) NOT NULL PRIMARY KEY
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Baghdad Users (completely separate from main system users)
CREATE TABLE IF NOT EXISTS `baghdad_users` (
  `id`            int(11)      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `username`      varchar(255) NOT NULL UNIQUE,
  `password_hash` varchar(255) NOT NULL,
  `role`          ENUM('admin','editor','viewer') NOT NULL DEFAULT 'viewer'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Baghdad Financial Ledger (Debt & Settlement)
CREATE TABLE IF NOT EXISTS `baghdad_financial_ledger` (
  `id`                varchar(50)    NOT NULL PRIMARY KEY,
  `entry_date`        varchar(50)    DEFAULT NULL,
  `name`              varchar(255)   DEFAULT NULL,
  `record_type`       ENUM('debt','settlement') NOT NULL,
  `amount`            decimal(12,2)  DEFAULT 0.00,
  `currency`          varchar(3)     NOT NULL DEFAULT 'USD',
  `exchange_rate`     decimal(12,4)  NOT NULL DEFAULT 1480.0000,
  `note`              varchar(255)   DEFAULT NULL,
  `invoice`           varchar(100)   DEFAULT NULL,
  `total_amount`      decimal(12,2)  DEFAULT 0.00,
  `save_percentage`   decimal(5,2)   DEFAULT 0.00,
  `save_amount`       decimal(12,2)  DEFAULT 0.00,
  `payable_amount`    decimal(12,2)  DEFAULT 0.00,
  `payment_status`    ENUM('unpaid','partial','paid') DEFAULT 'unpaid',
  `upfront_payment`   decimal(12,2)  DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Default admin account (password: baghdad123)
-- Change this after first login!
INSERT IGNORE INTO `baghdad_users` (`username`, `password_hash`, `role`)
VALUES ('baghdad_admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');
-- Note: the hash above is for "password" — the config.php will seed the real hash automatically.
-- Just let the system auto-create it on first page load.
