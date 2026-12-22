<?php
// ============================================================
//  api/ledger.php — CRUD for financial_ledger
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';

try {
    if ($action === 'save_ledger_entry' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);

        // Required fields
        if (empty($data['id']) || empty($data['date']) || empty($data['name']) || empty($data['record_type']) || !isset($data['amount'])) {
            echo json_encode(['error' => 'Missing required fields']);
            exit;
        }

        $stmt = $db->prepare("INSERT INTO `financial_ledger`
            (id, entry_date, name, record_type, amount, currency, exchange_rate, note, invoice, total_amount, save_percentage, save_amount, payable_amount, payment_status, upfront_payment)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        
        $stmt->execute([
            $data['id'],
            $data['date'],
            $data['name'],
            $data['record_type'], // 'debt' or 'settlement'
            $data['amount'],
            $data['currency'] ?? 'USD',
            $data['exchange_rate'] ?? 1480,
            $data['note'] ?? null,
            $data['invoice'] ?? null,
            $data['total_amount'] ?? 0,
            $data['save_percentage'] ?? 0,
            $data['save_amount'] ?? 0,
            $data['payable_amount'] ?? 0,
            $data['payment_status'] ?? 'unpaid',
            $data['upfront_payment'] ?? 0
        ]);

        $stmtName = $db->prepare("INSERT IGNORE INTO saved_names (name) VALUES (?)");
        $stmtName->execute([$data['name']]);
        
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'delete_ledger_entry') {
        requireRole(['admin', 'editor']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || empty($data['id'])) {
            echo json_encode(['error' => 'Invalid ID']);
            exit;
        }
        $stmt = $db->prepare("DELETE FROM `financial_ledger` WHERE id = ?");
        $stmt->execute([$data['id']]);
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'get_ledger_data') {
        requireAuth();
        
        // Fetch all transactions
        $stmt = $db->query("SELECT * FROM `financial_ledger` ORDER BY entry_date DESC, id DESC");
        $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Fetch saved names
        $stmtNames = $db->query("SELECT name FROM saved_names");
        $names = array_column($stmtNames->fetchAll(PDO::FETCH_ASSOC), 'name');

        // Calculate balances
        $balances = [];
        foreach ($entries as $e) {
            $n = $e['name'];
            if (!isset($balances[$n])) {
                $balances[$n] = 0;
            }
            if ($e['record_type'] === 'debt') {
                $balances[$n] += (float)$e['amount'];
            } else if ($e['record_type'] === 'settlement') {
                $balances[$n] -= (float)$e['amount'];
            }
        }

        echo json_encode([
            'success'  => true,
            'entries'  => $entries,
            'names'    => $names,
            'balances' => $balances
        ]);
        exit;
    }

    if ($action === 'get_debt_overview') {
        requireAuth();
        $debts = [];

        // --- Gasoline: entries with unpaid balance ---
        try {
            $rows = $db->query("SELECT g.id, g.entry_date, g.location AS name, g.currency, g.exchange_rate,
                CASE WHEN g.currency='IQD' THEN g.total ELSE g.total * g.exchange_rate END AS total_iqd,
                COALESCE((
                    SELECT SUM(CASE WHEN p.currency='IQD' THEN p.amount ELSE p.amount * COALESCE(NULLIF(p.exchange_rate,0), g.exchange_rate) END)
                    FROM erbil_gasoline_payments p WHERE p.entry_id = g.id
                ), 0) AS paid_iqd
                FROM erbil_gasoline g")->fetchAll(PDO::FETCH_ASSOC);
            foreach ($rows as $g) {
                $bal = (float)$g['total_iqd'] - (float)$g['paid_iqd'];
                if ($bal > 0.01) {
                    $rate = (float)$g['exchange_rate'] ?: 1480;
                    $debts[] = ['source'=>'Gasoline','id'=>$g['id'],'name'=>$g['name'],'project'=>'','date'=>$g['entry_date'],
                        'balance_iqd'=>$bal,'balance_usd'=>$bal/$rate,'currency'=>$g['currency'],'exchange_rate'=>$rate];
                }
            }
        } catch (Exception $e) {}

        // --- Construction: active contracts with remaining debt ---
        try {
            $contracts = $db->query("SELECT id, company_name, project_name, currency, exchange_rate
                FROM contraction_contracts WHERE status='active'")->fetchAll(PDO::FETCH_ASSOC);
            foreach ($contracts as $c) {
                $d = $db->prepare("SELECT COALESCE(SUM(total_amount * debt_pct / 100), 0) FROM contraction_deliveries WHERE contract_id=?");
                $d->execute([$c['id']]); $debt_portion = (float)$d->fetchColumn();
                $p = $db->prepare("SELECT COALESCE(SUM(amount_iqd), 0) FROM contraction_payments WHERE contract_id=?");
                $p->execute([$c['id']]); $total_paid = (float)$p->fetchColumn();
                $remaining = $debt_portion - $total_paid;
                if ($remaining > 0.01) {
                    $rate = (float)$c['exchange_rate'] ?: 1480;
                    $balIqd = $c['currency']==='USD' ? $remaining*$rate : $remaining;
                    $debts[] = ['source'=>'Construction','id'=>$c['id'],'name'=>$c['company_name'],'project'=>$c['project_name'],'date'=>date('Y-m-d'),
                        'balance_iqd'=>$balIqd,'balance_usd'=>$c['currency']==='USD'?$remaining:$remaining/$rate,'currency'=>$c['currency'],'exchange_rate'=>$rate];
                }
            }
        } catch (Exception $e) {}

        // --- Purchasing: contracts with unpaid savings ---
        try {
            $contracts = $db->query("SELECT id, company_name, project_name, currency, exchange_rate
                FROM purchasing_contracts")->fetchAll(PDO::FETCH_ASSOC);
            foreach ($contracts as $p) {
                $s = $db->prepare("SELECT COALESCE(SUM(save_amount), 0) FROM purchasing_months WHERE contract_id=? AND savings_paid=0");
                $s->execute([$p['id']]); $owed = (float)$s->fetchColumn();
                if ($owed > 0.01) {
                    $rate = (float)$p['exchange_rate'] ?: 1480;
                    $balIqd = $p['currency']==='IQD' ? $owed : $owed*$rate;
                    $debts[] = ['source'=>'Purchasing','id'=>$p['id'],'name'=>$p['company_name'],'project'=>$p['project_name'],'date'=>date('Y-m-d'),
                        'balance_iqd'=>$balIqd,'balance_usd'=>$p['currency']==='USD'?$owed:$owed/$rate,'currency'=>$p['currency'],'exchange_rate'=>$rate];
                }
            }
        } catch (Exception $e) {}

        echo json_encode(['success'=>true, 'debts'=>$debts]);
        exit;
    }

    echo json_encode(['error' => 'Invalid ledger action']);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
