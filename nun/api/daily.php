<?php
// ============================================================
//  api/daily.php — Daily Report
//  Returns all entries for the current calendar day.
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

requireAuth();

$targetTable = ($_GET['table'] ?? 'transport') === 'stone' ? 'crushed_stone_entries' : 'entries';
$today       = date('Y-m-d');

try {
    $stmt = $db->prepare(
        "SELECT * FROM `$targetTable`
         WHERE DATE(entry_date) = ?
         ORDER BY entry_date DESC, id DESC"
    );
    $stmt->execute([$today]);
    $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success'        => true,
        'period'         => 'daily',
        'date'           => $today,
        'entries'        => $entries,
        'total_revenue'  => round(array_sum(array_column($entries, 'total')),    2),
        'total_quantity' => round(array_sum(array_column($entries, 'quantity')), 2),
        'count'          => count($entries)
    ]);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
