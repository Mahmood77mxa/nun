<?php
// ============================================================
//  api/weekly.php — Weekly Report (ISO Mon–Sun)
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

requireAuth();

$targetTable = ($_GET['table'] ?? 'transport') === 'stone' ? 'crushed_stone_entries' : 'entries';
$monday      = date('Y-m-d', strtotime('monday this week'));
$sunday      = date('Y-m-d', strtotime('sunday this week'));

try {
    $stmt = $db->prepare(
        "SELECT * FROM `$targetTable`
         WHERE DATE(entry_date) BETWEEN ? AND ?
         ORDER BY entry_date DESC, id DESC"
    );
    $stmt->execute([$monday, $sunday]);
    $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success'        => true,
        'period'         => 'weekly',
        'week_start'     => $monday,
        'week_end'       => $sunday,
        'week_number'    => date('W'),
        'entries'        => $entries,
        'total_revenue'  => round(array_sum(array_column($entries, 'total')),    2),
        'total_quantity' => round(array_sum(array_column($entries, 'quantity')), 2),
        'count'          => count($entries)
    ]);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
