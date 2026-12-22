<?php
// ============================================================
//  api/home_flow_lib.php — Monthly totals per module (USD) for the home chart
//  Shared by api/home_flow.php (Erbil) and baghdad/api/home_flow.php
// ============================================================

/** SQL expression: amount in USD, using the rate stored with the record */
function flowUsd(string $amount, string $currency, string $rate): string {
    return "CASE WHEN $currency = 'USD' THEN $amount ELSE $amount / COALESCE(NULLIF($rate, 0), 1480) END";
}

/** Entries table: amounts recorded per month */
function flowEntries(string $table, string $amount = 'total', string $where = '1=1'): string {
    return "SELECT LEFT(entry_date, 7) AS m, SUM(" . flowUsd($amount, 'currency', 'exchange_rate') . ") AS v
            FROM `$table` WHERE $where GROUP BY m";
}

/** Payments table: amounts paid per month. The JOIN skips payments whose entry was deleted. */
function flowPayments(string $payments, string $entries): string {
    return "SELECT LEFT(p.payment_date, 7) AS m, SUM(" . flowUsd('p.amount', 'p.currency', 'p.exchange_rate') . ") AS v
            FROM `$payments` p JOIN `$entries` e ON e.id = p.entry_id GROUP BY m";
}

/** Contraction: deliveries have no rate of their own, so the contract's rate is used */
function flowContraction(string $prefix): array {
    return [
        'recorded' => ["SELECT LEFT(d.entry_date, 7) AS m, SUM(" . flowUsd('d.total_amount', 'd.currency', 'c.exchange_rate') . ") AS v
                        FROM `{$prefix}contraction_deliveries` d JOIN `{$prefix}contraction_contracts` c ON c.id = d.contract_id GROUP BY m"],
        'paid'     => ["SELECT LEFT(p.entry_date, 7) AS m, SUM(" . flowUsd('p.amount_local', 'p.currency', 'p.exchange_rate') . ") AS v
                        FROM `{$prefix}contraction_payments` p JOIN `{$prefix}contraction_contracts` c ON c.id = p.contract_id GROUP BY m"],
    ];
}

/** Purchasing: the upfront part is paid with the month, the withheld part once settled */
function flowPurchasing(): array {
    return [
        'recorded' => [flowEntries('purchasing_months', 'monthly_amount')],
        'paid'     => [flowEntries('purchasing_months', '(payable_amount + IF(savings_paid = 1, save_amount, 0))')],
    ];
}

/** Runs the queries and prints { success, modules: [{ key, recorded: {month: usd}, paid: {month: usd} }] } */
function outputFlow(PDO $db, array $modules): void {
    $out = [];
    foreach ($modules as $key => $sources) {
        $row = ['key' => $key];
        foreach (['recorded', 'paid'] as $kind) {
            if (!$sources[$kind]) { $row[$kind] = null; continue; } // module does not track this
            $months = [];
            foreach ($sources[$kind] as $sql) {
                try {
                    $rows = $db->query($sql)->fetchAll(PDO::FETCH_ASSOC);
                } catch (PDOException $e) {
                    // Some module tables are only created when the module is first opened
                    if ($e->getCode() === '42S02') continue;
                    throw $e;
                }
                foreach ($rows as $r) {
                    if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', (string)$r['m'])) continue;
                    $months[$r['m']] = round(($months[$r['m']] ?? 0) + (float)$r['v'], 2);
                }
            }
            $row[$kind] = (object)$months;
        }
        $out[] = $row;
    }
    echo json_encode(['success' => true, 'modules' => $out]);
}
