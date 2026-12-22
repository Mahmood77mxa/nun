<?php
// ============================================================
//  api/home_flow.php — Home page money flow chart (Erbil)
// ============================================================
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/home_flow_lib.php';
header('Content-Type: application/json');
requireAuth();

try {
    outputFlow($db, [
        'transport'        => ['recorded' => [flowEntries('entries')],               'paid' => [flowPayments('transport_payments', 'entries')]],
        'stone'            => ['recorded' => [flowEntries('crushed_stone_entries')], 'paid' => [flowPayments('stone_payments', 'crushed_stone_entries')]],
        'cemet'            => ['recorded' => [flowEntries('cemet_entries')],         'paid' => [flowPayments('cemet_payments', 'cemet_entries')]],
        'additives'        => ['recorded' => [flowEntries('additives_entries')],     'paid' => [flowPayments('additives_payments', 'additives_entries')]],
        'gasoline-acct'    => ['recorded' => [flowEntries('erbil_gasoline')],        'paid' => [flowPayments('erbil_gasoline_payments', 'erbil_gasoline')]],
        'contraction'      => flowContraction(''),
        'contraction-debt' => ['recorded' => [flowEntries('erbil_contraction_debt_entries', 'amount')],
                               'paid'     => [flowPayments('erbil_contraction_debt_payments', 'erbil_contraction_debt_entries')]],
        'purchasing'       => flowPurchasing(),
        'debt'             => ['recorded' => [flowEntries('financial_ledger', 'amount', "record_type = 'debt'")],
                               'paid'     => [flowEntries('financial_ledger', 'amount', "record_type = 'settlement'")]],
    ]);
} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
