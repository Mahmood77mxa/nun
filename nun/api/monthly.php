<?php
// ============================================================
//  api/monthly.php — Monthly Report
//  Accepts optional ?year=YYYY&month=MM, defaults to current month.
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

requireAuth();

$targetTable = ($_GET['table'] ?? 'transport') === 'stone' ? 'crushed_stone_entries' : 'entries';
$year        = (int) ($_GET['year']  ?? date('Y'));
$month       = (int) ($_GET['month'] ?? date('m'));
$firstDay    = sprintf('%04d-%02d-01', $year, $month);
$lastDay     = date('Y-m-t', strtotime($firstDay));

try {
    $stmt = $db->prepare(
        "SELECT * FROM `$targetTable`
         WHERE DATE(entry_date) BETWEEN ? AND ?
         ORDER BY entry_date DESC, id DESC"
    );
    $stmt->execute([$firstDay, $lastDay]);
    $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success'        => true,
        'period'         => 'monthly',
        'year'           => $year,
        'month'          => $month,
        'month_start'    => $firstDay,
        'month_end'      => $lastDay,
        'entries'        => $entries,
        'total_revenue'  => round(array_sum(array_column($entries, 'total')),    2),
        'total_quantity' => round(array_sum(array_column($entries, 'quantity')), 2),
        'count'          => count($entries)
    ]);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
