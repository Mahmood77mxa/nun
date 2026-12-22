<?php
// ============================================================
//  baghdad/api/home_flow.php — Home page money flow chart (Baghdad)
// ============================================================
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/../../api/home_flow_lib.php';
header('Content-Type: application/json');
requireAuth();

// Stone and transport entries are copied into the debt ledger automatically
// (see entries.php) — leave the copies out so they are not counted twice.
$ownDebts = "record_type = 'debt' AND COALESCE(note, '') NOT LIKE 'From Stone%' AND COALESCE(note, '') NOT LIKE 'From Transport%'";

try {
    outputFlow($db, [
        // Additives entries are stored in baghdad_transport too (see entries.php).
        // Transport and stone are paid through the debt ledger, not per module.
        'transport'     => ['recorded' => [flowEntries('baghdad_transport')], 'paid' => []],
        'stone'         => ['recorded' => [flowEntries('baghdad_stone')],     'paid' => []],
        'cemet'         => ['recorded' => [flowEntries('baghdad_cemet')],     'paid' => [flowPayments('baghdad_cemet_payments', 'baghdad_cemet')]],
        'gasoline-acct' => ['recorded' => [flowEntries('baghdad_gasoline'), flowEntries('baghdad_gasoline_cement')],
                            'paid'     => [flowPayments('baghdad_gasoline_payments', 'baghdad_gasoline'),
                                           flowPayments('baghdad_gasoline_cement_payments', 'baghdad_gasoline_cement')]],
        'contraction'   => flowContraction('baghdad_'),
        'purchasing'    => flowPurchasing(),
        'debt'          => ['recorded' => [flowEntries('baghdad_financial_ledger', 'amount', $ownDebts)],
                            'paid'     => [flowEntries('baghdad_financial_ledger', 'amount', "record_type = 'settlement'")]],
    ]);
} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
