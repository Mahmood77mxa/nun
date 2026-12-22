<?php
// ============================================================
//  api/yearly.php — Yearly Report
//  Returns all entries for a year + month-by-month breakdown.
//  Accepts optional ?year=YYYY, defaults to current year.
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

requireAuth();

$tableParam  = $_GET['table'] ?? 'transport';
if ($tableParam === 'stone') {
    $targetTable = 'crushed_stone_entries';
} elseif ($tableParam === 'gasoline') {
    $targetTable = 'gasoline_entries';
} else {
    $targetTable = 'entries';
}
$year        = (int) ($_GET['year'] ?? date('Y'));

try {
    $stmt = $db->prepare(
        "SELECT * FROM `$targetTable`
         WHERE YEAR(entry_date) = ?
         ORDER BY entry_date DESC, id DESC"
    );
    $stmt->execute([$year]);
    $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Build month-by-month breakdown
    $byMonth = [];
    foreach ($entries as $e) {
        $m = (int) date('m', strtotime($e['entry_date']));
        if (!isset($byMonth[$m])) {
            $byMonth[$m] = ['month' => $m, 'count' => 0, 'total_revenue' => 0.0, 'total_quantity' => 0.0];
        }
        $byMonth[$m]['count']++;
        $byMonth[$m]['total_revenue']  += (float) ($e['total'] ?? 0);
        $byMonth[$m]['total_quantity'] += (float) ($e['quantity'] ?? $e['litter'] ?? 0);
    }
    ksort($byMonth);
    $breakdown = array_values(array_map(function ($row) {
        $row['total_revenue']  = round($row['total_revenue'],  2);
        $row['total_quantity'] = round($row['total_quantity'], 2);
        return $row;
    }, $byMonth));

    echo json_encode([
        'success'           => true,
        'period'            => 'yearly',
        'year'              => $year,
        'entries'           => $entries,
        'monthly_breakdown' => $breakdown,
        'total_revenue'     => round(array_sum(array_column($entries, 'total')),    2),
        'total_quantity'    => round(array_sum(array_column($entries, $tableParam === 'gasoline' ? 'litter' : 'quantity')), 2),
        'count'             => count($entries)
    ]);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
