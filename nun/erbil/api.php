<?php
// ============================================================
//  erbil/api.php — Router for Erbil Branch
//  Delegates to the parent api/ handlers (no code duplication).
// ============================================================

$action = $_GET['action'] ?? '';

// ---- Auth & User Management ----
if (in_array($action, ['login', 'logout', 'auth_status', 'get_csrf_token', 'get_users', 'add_user', 'delete_user', 'change_password', 'update_user'])) {
    require __DIR__ . '/../api/auth.php';
    exit;
}

// ---- CRUD Entries ----
if (in_array($action, ['save_entry', 'update_entry', 'delete_entry', 'get_data', 'clear_data', 'export_csv'])) {
    require __DIR__ . '/../api/entries.php';
    exit;
}

// ---- Financial Ledger ----
if (in_array($action, ['save_ledger_entry', 'delete_ledger_entry', 'get_ledger_data', 'get_debt_overview'])) {
    require __DIR__ . '/../api/ledger.php';
    exit;
}

// ---- Period Reports ----
$reportMap = [
    'report_daily'   => '/../api/daily.php',
    'report_weekly'  => '/../api/weekly.php',
    'report_monthly' => '/../api/monthly.php',
    'report_yearly'  => '/../api/yearly.php',
];

if (isset($reportMap[$action])) {
    require __DIR__ . $reportMap[$action];
    exit;
}

// ---- Contraction Debt Module ----
$contractionActions = [
    'get_contracts', 'save_contract', 'update_contract_status', 'delete_contract',
    'get_months', 'save_month', 'delete_month', 'settle_savings',
    'get_deliveries', 'save_delivery', 'update_delivery', 'delete_delivery',
    'get_payments', 'save_payment', 'delete_payment',
];
if (in_array($action, $contractionActions)) {
    require __DIR__ . '/../api/contraction.php';
    exit;
}

// ---- Purchasing / Supplier Debt Module ----
$purchasingActions = [
    'get_purchasing_contracts', 'save_purchasing_contract', 'update_purchasing_status', 'delete_purchasing_contract',
    'get_purchasing_months', 'save_purchasing_month', 'delete_purchasing_month', 'settle_purchasing_savings', 'settle_purchasing_month'
];
if (in_array($action, $purchasingActions)) {
    require __DIR__ . '/../api/purchasing.php';
    exit;
}

// ---- Gasoline Accounting Module ----
$gasolineActions = [
    'get_gasoline_entries', 'save_gasoline_entry', 'update_gasoline_entry', 'delete_gasoline_entry',
    'get_gasoline_payments', 'save_gasoline_payment', 'update_gasoline_payment', 'delete_gasoline_payment',
    'get_gasoline_companies', 'save_gasoline_company', 'delete_gasoline_company'
];
if (in_array($action, $gasolineActions)) {
    require __DIR__ . '/../api/gasoline_accounting.php';
    exit;
}

// ---- Contraction Debt Module ----
$cdebtActions = [
    'get_cdebt_companies', 'save_cdebt_company', 'delete_cdebt_company',
    'get_cdebt_entries', 'save_cdebt_entry', 'update_cdebt_entry', 'delete_cdebt_entry',
    'get_cdebt_payments', 'save_cdebt_payment', 'update_cdebt_payment', 'delete_cdebt_payment',
];
if (in_array($action, $cdebtActions)) {
    require __DIR__ . '/../api/contraction_debt.php';
    exit;
}

// ---- Material Finance (Additives, Cement, Stone, Sand) ----
$matFinanceActions = [
    'get_mat_entries_finance', 'get_mat_payments',
    'save_mat_payment', 'update_mat_payment', 'delete_mat_payment',
    'pay_all_mat', 'get_mat_all_payments',
    'get_mat_companies', 'save_mat_company', 'delete_mat_company',
];
if (in_array($action, $matFinanceActions)) {
    require __DIR__ . '/../api/material_finance.php';
    exit;
}

// ---- Home money flow chart ----
if ($action === 'get_home_flow') {
    require __DIR__ . '/../api/home_flow.php';
    exit;
}

// ---- Fallback ----
header('Content-Type: application/json');
echo json_encode(['error' => 'Invalid action: ' . htmlspecialchars($action)]);
