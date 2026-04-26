<?php
// ============================================================
//  api.php — Central Router
//  All logic lives in the api/ folder.
//  The frontend always calls api.php — this file delegates.
// ============================================================

$action = $_GET['action'] ?? '';

// ---- Auth & User Management ----
if (in_array($action, ['login', 'logout', 'auth_status', 'get_users', 'add_user', 'delete_user'])) {
    require __DIR__ . '/api/auth.php';
    exit;
}

// ---- CRUD Entries ----
if (in_array($action, ['save_entry', 'update_entry', 'delete_entry', 'get_data', 'clear_data', 'export_csv'])) {
    require __DIR__ . '/api/entries.php';
    exit;
}

// ---- Period Reports ----
$reportMap = [
    'report_daily'   => '/api/daily.php',
    'report_weekly'  => '/api/weekly.php',
    'report_monthly' => '/api/monthly.php',
    'report_yearly'  => '/api/yearly.php',
];

if (isset($reportMap[$action])) {
    require __DIR__ . $reportMap[$action];
    exit;
}

// ---- Fallback ----
header('Content-Type: application/json');
echo json_encode(['error' => 'Invalid action: ' . htmlspecialchars($action)]);
