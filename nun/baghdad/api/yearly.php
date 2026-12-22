<?php
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');
requireAuth();
$tableParam  = $_GET['table'] ?? 'transport';
$targetTable = $tableParam === 'stone' ? 'baghdad_stone' : 'baghdad_transport';
$year        = (int) ($_GET['year'] ?? date('Y'));
try {
    $stmt = $db->prepare("SELECT * FROM `$targetTable` WHERE entry_date LIKE ? ORDER BY entry_date DESC, id DESC");
    $stmt->execute(["$year-%"]);
    $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $byMonth = [];
    foreach ($entries as $e) {
        $m = (int) date('m', strtotime($e['entry_date']));
        if (!isset($byMonth[$m])) $byMonth[$m] = ['month' => $m, 'count' => 0, 'total_revenue' => 0.0, 'total_quantity' => 0.0];
        $byMonth[$m]['count']++;
        $byMonth[$m]['total_revenue']  += (float) ($e['total'] ?? 0);
        $byMonth[$m]['total_quantity'] += (float) ($e['quantity'] ?? 0);
    }
    ksort($byMonth);
    echo json_encode([
        'success'           => true,
        'year'              => $year,
        'entries'           => $entries,
        'monthly_breakdown' => array_values($byMonth),
        'total_revenue'     => round(array_sum(array_column($entries, 'total')), 2),
        'total_quantity'    => round(array_sum(array_column($entries, 'quantity')), 2),
        'count'             => count($entries)
    ]);
} catch (Exception $e) { echo json_encode(['error' => $e->getMessage()]); }
