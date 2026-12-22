// ============================================================
//  assets/js/modules/purchasing.js
//  Purchasing / Supplier Debt Module
//  Business logic:
//    We pay supplier a monthly amount → 30% saved (withheld as debt) + 70% paid to them
//    At project completion → we release ALL saved months' 30% to the supplier
// ============================================================

const PurchasingModule = (() => {
    'use strict';

    // ---- State ----
    let contracts    = [];
    let activeContract = null;
    let monthEntries = [];
    let totals       = {};

    // ---- API helpers ----
    const api = async (params, body = null) => {
        const url = 'api.php?' + new URLSearchParams(params).toString();
        const opts = body
            ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
            : { method: 'GET' };
        const r = await fetch(url, opts);
        return r.json();
    };

    const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

    // ---- Format helpers ----
    const fmt = (n, cur = 'USD') => {
        const v = parseFloat(n) || 0;
        if (cur === 'IQD') return v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' IQD';
        return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const monthName = d => {
        if (!d) return '';
        const [y, m] = d.split('-');
        return new Date(+y, +m - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    };

    // ============================================================
    //  CONTRACTS LIST VIEW
    // ============================================================
    const loadContracts = async () => {
        const res = await api({ action: 'get_purchasing_contracts' });
        if (res.error) { showToast(res.error, 'error'); return; }
        contracts = res.contracts || [];
        renderContractsList();
    };

    const renderContractsList = () => {
        const container = document.getElementById('purchasing-contracts-list');
        if (!container) return;

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';

        if (!contracts.length) {
            container.innerHTML = `
                <div class="empty-state" style="padding:3rem; text-align:center; color:var(--text-secondary);">
                    <i class="fa-solid fa-truck-fast" style="font-size:2.5rem; margin-bottom:1rem; opacity:.4;"></i>
                    <p>${canEdit ? 'No purchasing contracts yet. Create your first supplier contract above.' : 'No data here.'}</p>
                </div>`;
            return;
        }

        container.innerHTML = contracts.map(c => {
            const s = c.summary || {};
            const totalSaved   = parseFloat(s.total_saved)   || 0;
            const totalBilled  = parseFloat(s.total_billed)  || 0;
            const statusClass  = c.status === 'completed' ? 'status-completed' : 'status-active';
            const statusLabel  = c.status === 'completed' ? 'Completed' : 'Active';
            return `
            <div class="contraction-card glass-card" id="pc-${c.id}">
                <div class="cc-header">
                    <div class="cc-title-block">
                        <span class="cc-status ${statusClass}">${statusLabel}</span>
                        <h3 class="cc-company">${escHtml(c.company_name)}</h3>
                        ${c.project_name ? `<span class="cc-project"><i class="fa-solid fa-hard-hat"></i> ${escHtml(c.project_name)}</span>` : ''}
                    </div>
                    <div class="cc-actions">
                        <button class="btn btn-secondary btn-sm" onclick="PurchasingModule.openContract('${c.id}')">
                            <i class="fa-solid fa-folder-open"></i> Open
                        </button>
                        ${canEdit ? `<button class="btn btn-danger btn-sm" onclick="PurchasingModule.deleteContract('${c.id}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>` : ''}
                    </div>
                </div>
                <div class="cc-stats-row">
                    <div class="cc-stat">
                        <span class="cc-stat-label"><i class="fa-solid fa-calendar-days"></i> Months Logged</span>
                        <span class="cc-stat-value">${s.total_months || 0}</span>
                    </div>
                    <div class="cc-stat">
                        <span class="cc-stat-label"><i class="fa-solid fa-money-bill-wave"></i> Total Purchased</span>
                        <span class="cc-stat-value">${fmt(totalBilled, c.currency)}</span>
                    </div>
                    <div class="cc-stat cc-stat-save">
                        <span class="cc-stat-label"><i class="fa-solid fa-piggy-bank"></i> We Saved/Debt (${c.save_pct}%)</span>
                        <span class="cc-stat-value" style="color:var(--accent-color);">${fmt(totalSaved, c.currency)}</span>
                    </div>
                    <div class="cc-stat">
                        <span class="cc-stat-label"><i class="fa-solid fa-percent"></i> Split</span>
                        <span class="cc-stat-value">${c.save_pct}% / ${c.payable_pct}%</span>
                    </div>
                </div>
                <div class="cc-footer">
                    <span><i class="fa-solid fa-calendar-check"></i> Started: ${c.start_date || '—'}</span>
                    ${c.note ? `<span><i class="fa-solid fa-note-sticky"></i> ${escHtml(c.note)}</span>` : ''}
                </div>
            </div>`;
        }).join('');
    };

    // ============================================================
    //  CONTRACT DETAIL VIEW (Months)
    // ============================================================
    const openContract = async (id) => {
        activeContract = contracts.find(c => c.id === id);
        if (!activeContract) return;

        // Switch to detail view
        document.getElementById('purchasing-contracts-view').classList.add('hidden');
        document.getElementById('purchasing-detail-view').classList.remove('hidden');

        // Hide month form for viewers
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const addMonthCard = document.getElementById('pm-add-month-card');
        if (addMonthCard) addMonthCard.style.display = canEdit ? '' : 'none';

        // Populate header
        document.getElementById('pc-detail-company').textContent = activeContract.company_name;
        document.getElementById('pc-detail-project').textContent = activeContract.project_name || '';
        document.getElementById('pc-detail-split').textContent   = `${activeContract.save_pct}% withheld / ${activeContract.payable_pct}% paid upfront`;

        // Pre-fill new month form defaults
        document.getElementById('pm-monthly-amount').value  = activeContract.monthly_amount || '';
        document.getElementById('pm-save-pct').value        = activeContract.save_pct;
        document.getElementById('pm-payable-pct').value     = activeContract.payable_pct;
        document.getElementById('pm-currency').value        = activeContract.currency;
        document.getElementById('pm-date').value            = new Date().toISOString().slice(0, 7);
        calcMonthSplit();

        await loadMonths();
    };

    const loadMonths = async () => {
        if (!activeContract) return;
        const res = await api({ action: 'get_purchasing_months', contract_id: activeContract.id });
        if (res.error) { showToast(res.error, 'error'); return; }
        monthEntries = res.months || [];
        totals       = res.totals || {};
        renderMonthsSummary();
        renderMonthsTable();
    };

    const renderMonthsSummary = () => {
        const cur = activeContract.currency;
        const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = fmt(val, cur); };
        set('pc-total-billed',       totals.total_billed);
        set('pc-total-saved',        totals.total_saved);
        set('pc-total-payable',      totals.total_payable);
        set('pc-savings-owed',       totals.savings_owed);
        // card stat boxes (Erbil layout)
        set('pc-total-billed-card',  totals.total_billed);
        set('pc-total-saved-card',   totals.total_saved);
        set('pc-total-payable-card', totals.total_payable);
        set('pc-savings-owed-card',  totals.savings_owed);
    };

    const renderMonthsTable = () => {
        const tbody = document.getElementById('pm-tbody');
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        if (!monthEntries.length) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-secondary); padding:2rem;">${canEdit ? 'No months recorded yet.' : 'No data here.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = monthEntries.map((m, idx) => {
            const savedClass = m.savings_paid ? 'savings-paid' : 'savings-owed';
            const savedBadge = m.savings_paid
                ? `<span class="badge badge-success"><i class="fa-solid fa-check"></i> Paid Off</span>`
                : `<span class="badge badge-warn"><i class="fa-solid fa-clock"></i> Unpaid Debt</span>`;
            const settleBtn = canEdit && !m.savings_paid
                ? `<button class="btn btn-sm" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;border:none;margin-left:.4rem;" onclick="PurchasingModule.settleMonth('${m.id}')">
                       <i class="fa-solid fa-check"></i> Pay Off
                   </button>`
                : '';
            return `<tr>
                <td>${idx + 1}</td>
                <td><strong>${escHtml(m.month_label || m.entry_date)}</strong></td>
                <td>${fmt(m.monthly_amount, m.currency)}</td>
                <td>
                    <div class="split-cell">
                        <span class="split-save">${fmt(m.save_amount, m.currency)} <small>(${m.save_pct}%) withheld</small></span>
                        <span class="split-pay">${fmt(m.payable_amount, m.currency)} <small>(${m.payable_pct}%) paid</small></span>
                    </div>
                </td>
                <td class="${savedClass}">${savedBadge}${settleBtn}</td>
                <td>${m.note ? escHtml(m.note) : '<span style="opacity:.4">—</span>'}</td>
                ${canEdit ? `<td style="text-align:right;">
                    <button class="btn btn-danger btn-xs" onclick="PurchasingModule.deleteMonth('${m.id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>` : '<td></td>'}
            </tr>`;
        }).join('');
    };

    // ============================================================
    //  FORMS
    // ============================================================
    const calcMonthSplit = (source = 'save') => {
        const amount  = parseFloat(document.getElementById('pm-monthly-amount').value) || 0;
        let savePct = parseFloat(document.getElementById('pm-save-pct').value) || 0;
        let payPct  = parseFloat(document.getElementById('pm-payable-pct').value) || 0;

        if (source === 'pay') {
            savePct = 100 - payPct;
            document.getElementById('pm-save-pct').value = savePct.toFixed(2);
        } else {
            payPct = 100 - savePct;
            document.getElementById('pm-payable-pct').value = payPct.toFixed(2);
        }

        document.getElementById('pm-save-amount').value    = (amount * savePct / 100).toFixed(2);
        document.getElementById('pm-payable-amount').value = (amount * payPct / 100).toFixed(2);
        document.getElementById('pm-preview-save').textContent    = fmt(amount * savePct / 100, document.getElementById('pm-currency').value);
        document.getElementById('pm-preview-payable').textContent = fmt(amount * payPct / 100, document.getElementById('pm-currency').value);
    };

    const calcContractSplit = (source = 'save') => {
        let savePct = parseFloat(document.getElementById('np-save-pct').value) || 0;
        let payPct = parseFloat(document.getElementById('np-payable-pct').value) || 0;

        if (source === 'pay') {
            savePct = 100 - payPct;
            document.getElementById('np-save-pct').value = savePct.toFixed(2);
        } else {
            payPct = 100 - savePct;
            document.getElementById('np-payable-pct').value = payPct.toFixed(2);
        }

        const elW = document.getElementById('np-preview-withhold');
        const elP = document.getElementById('np-preview-pay');
        if (elW) elW.textContent = Math.round(savePct) + '%';
        if (elP) elP.textContent = Math.round(payPct) + '%';

        const amount = parseFloat(document.getElementById('np-monthly-amount')?.value) || 0;
        const cur    = document.getElementById('np-currency')?.value || 'USD';
        const elWA   = document.getElementById('np-preview-withhold-amt');
        const elPA   = document.getElementById('np-preview-pay-amt');
        if (elWA) elWA.textContent = amount > 0 ? fmt(amount * savePct / 100, cur) : '';
        if (elPA) elPA.textContent = amount > 0 ? fmt(amount * payPct / 100, cur) : '';
    };

    // Save new contract
    const saveContract = async () => {
        const company = document.getElementById('np-company').value.trim();
        const monthly = parseFloat(document.getElementById('np-monthly-amount').value);
        if (!company || !monthly) { showToast('Supplier company and monthly amount are required.', 'warn'); return; }

        const savePct = parseFloat(document.getElementById('np-save-pct').value) || 30;
        const data = {
            id:             uid(),
            created_at:     new Date().toISOString().slice(0, 10),
            company_name:   company,
            project_name:   document.getElementById('np-project').value.trim(),
            monthly_amount: monthly,
            currency:       document.getElementById('np-currency').value,
            exchange_rate:  parseFloat(document.getElementById('np-exchange-rate').value) || 1480,
            save_pct:       savePct,
            payable_pct:    100 - savePct,
            start_date:     document.getElementById('np-start-date').value,
            note:           document.getElementById('np-note').value.trim()
        };

        const res = await api({ action: 'save_purchasing_contract' }, data);
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast('Supplier contract saved!', 'success');
        document.getElementById('new-purchasing-form').reset();
        calcContractSplit();
        await loadContracts();
        // Collapse form
        document.getElementById('new-purchasing-panel').classList.add('hidden');
    };

    // Save new month entry
    const saveMonth = async () => {
        if (!activeContract) return;
        const amount = parseFloat(document.getElementById('pm-monthly-amount').value);
        if (!amount) { showToast('Monthly amount is required.', 'warn'); return; }

        const savePct  = parseFloat(document.getElementById('pm-save-pct').value) || 30;
        const payPct   = 100 - savePct;
        const dateVal  = document.getElementById('pm-date').value; // YYYY-MM
        const label    = dateVal ? monthName(dateVal + '-01') : '';

        const data = {
            id:             uid(),
            contract_id:    activeContract.id,
            entry_date:     dateVal ? dateVal + '-01' : new Date().toISOString().slice(0, 10),
            month_label:    label,
            monthly_amount: amount,
            save_pct:       savePct,
            save_amount:    +(amount * savePct / 100).toFixed(2),
            payable_pct:    payPct,
            payable_amount: +(amount * payPct / 100).toFixed(2),
            currency:       document.getElementById('pm-currency').value,
            exchange_rate:  parseFloat(document.getElementById('pm-exchange-rate').value) || 1480,
            note:           document.getElementById('pm-note').value.trim()
        };

        const res = await api({ action: 'save_purchasing_month' }, data);
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast('Month entry saved!', 'success');
        document.getElementById('pm-note').value = '';
        // Advance to next month
        if (dateVal) {
            const [y, m] = dateVal.split('-').map(Number);
            const next   = new Date(y, m, 1);
            document.getElementById('pm-date').value = next.toISOString().slice(0, 7);
        }
        await loadMonths();
    };

    const settleMonth = (id) => {
        const m = monthEntries.find(e => e.id === id);
        const label = m ? (m.month_label || m.entry_date) : 'this month';
        showConfirmDialog(
            `Mark "${label}" debt as Paid Off? This cannot be undone.`,
            async () => {
                const res = await api({ action: 'settle_purchasing_month' }, { id });
                if (res.error) { showToast(res.error, 'error'); return; }
                showToast('Month debt marked as Paid Off.', 'success');
                await loadMonths();
            },
            'warn', 'Pay Off Debt', 'Yes, Pay Off', 'Cancel'
        );
    };

    const deleteMonth = (id) => {
        showConfirmDialog(
            'Delete this month entry? This action cannot be undone.',
            async () => {
                const res = await api({ action: 'delete_purchasing_month' }, { id });
                if (res.error) { showToast(res.error, 'error'); return; }
                showToast('Month deleted.', 'success');
                await loadMonths();
            },
            'danger', 'Delete Month Entry', 'Delete', 'Cancel'
        );
    };

    const deleteContract = (id) => {
        const c = contracts.find(x => x.id === id);
        const name = c ? escHtml(c.company_name) : 'this contract';
        showConfirmDialog(
            `Delete contract for "${name}" and ALL its month entries? This cannot be undone.`,
            async () => {
                const res = await api({ action: 'delete_purchasing_contract' }, { id });
                if (res.error) { showToast(res.error, 'error'); return; }
                showToast('Contract deleted.', 'success');
                await loadContracts();
            },
            'danger', 'Delete Contract', 'Delete', 'Cancel'
        );
    };

    // Project completion — settle all pending savings
    const settleSavings = () => {
        if (!activeContract) return;
        const owed = parseFloat(totals.savings_owed) || 0;
        showConfirmDialog(
            `Mark purchasing COMPLETE and release ${fmt(owed, activeContract.currency)} in withheld debt to the supplier?\n\nThis marks all unpaid month debts as "Paid Off".`,
            async () => {
                const res = await api({ action: 'settle_purchasing_savings' }, { contract_id: activeContract.id });
                if (res.error) { showToast(res.error, 'error'); return; }
                showToast('Debt settled! Purchasing marked as complete.', 'success');
                activeContract.status = 'completed';
                document.getElementById('pc-detail-company').innerHTML =
                    `${escHtml(activeContract.company_name)} <span class="cc-status status-completed">Completed</span>`;
                await loadMonths();
                await loadContracts();
            },
            'warn', 'Complete & Settle Debt', 'Yes, Settle', 'Cancel'
        );
    };

    // Print report for a contract
    const printReport = (lang) => {
        if (!activeContract) return;
        if (!lang) { showLangPickerDialog(l => printReport(l)); return; }
        const cur = activeContract.currency;
        const rows = monthEntries.map((m, i) => `
            <tr>
                <td style="text-align:center;">${i + 1}</td>
                <td>${escHtml(m.month_label || m.entry_date)}</td>
                <td style="text-align:right;">${fmt(m.monthly_amount, cur)}</td>
                <td style="text-align:right; color:#2563eb;">${fmt(m.save_amount, cur)} (${m.save_pct}%)</td>
                <td style="text-align:right; color:#16a34a;">${fmt(m.payable_amount, cur)} (${m.payable_pct}%)</td>
                <td style="text-align:center;">${m.savings_paid ? '✅ Paid' : '⏳ Unpaid'}</td>
                <td>${m.note ? escHtml(m.note) : ''}</td>
            </tr>`).join('');

        const html = AutoI18n.translateDoc(`<!DOCTYPE html><html><head>
            <meta charset="UTF-8">
            <title>Purchasing Supplier Report — ${escHtml(activeContract.company_name)}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 2cm; color: #111; }
                h1 { font-size: 1.4rem; margin-bottom: 0.25rem; }
                .meta { color: #555; font-size: .85rem; margin-bottom: 1.5rem; }
                table { width: 100%; border-collapse: collapse; font-size: .85rem; }
                th { background: #1e293b; color: #fff; padding: .5rem .6rem; text-align: left; }
                td { border-bottom: 1px solid #e2e8f0; padding: .45rem .6rem; }
                tr:last-child td { border-bottom: none; }
                .totals { margin-top: 1.5rem; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 1rem; }
                .totals h3 { margin: 0 0 .5rem; font-size: .95rem; color: #0369a1; }
                .totals table td { border: none; padding: .25rem .4rem; }
                @media print { @page{margin:0;size:A4 landscape} button { display:none; } body{padding:10mm;} }
            </style>
        </head><body>
            <h1>🚚 Purchasing & Supplier Debt Report</h1>
            <div class="meta">
                Supplier: <strong>${escHtml(activeContract.company_name)}</strong>
                ${activeContract.project_name ? ' | Project: <strong>' + escHtml(activeContract.project_name) + '</strong>' : ''}
                | Started: <strong>${activeContract.start_date || '—'}</strong>
                | Status: <strong>${activeContract.status === 'completed' ? 'Completed' : 'Active'}</strong>
                | Split: <strong>${activeContract.save_pct}% Withheld / ${activeContract.payable_pct}% Paid Upfront</strong>
            </div>
            <table>
                <thead><tr>
                    <th>#</th><th>Month</th><th>Total Cost</th>
                    <th>We Withheld (Debt)</th><th>We Paid Supplier</th>
                    <th>Debt Status</th><th>Note</th>
                </tr></thead>
                <tbody>${rows}</tbody>
            </table>
            <div class="totals">
                <h3>📊 Totals Summary</h3>
                <table>
                    <tr><td>Total Months:</td><td><strong>${totals.total_months || 0}</strong></td></tr>
                    <tr><td>Total Purchased:</td><td><strong>${fmt(totals.total_billed, cur)}</strong></td></tr>
                    <tr><td>Total We Withheld (${activeContract.save_pct}%):</td><td><strong style="color:#2563eb;">${fmt(totals.total_saved, cur)}</strong></td></tr>
                    <tr><td>Total We Paid (${activeContract.payable_pct}%):</td><td><strong style="color:#16a34a;">${fmt(totals.total_payable, cur)}</strong></td></tr>
                    <tr><td>Outstanding Debt to Supplier:</td><td><strong style="color:#dc2626;">${fmt(totals.savings_owed, cur)}</strong></td></tr>
                </table>
            </div>
            <script>window.print();<\/script>
        </body></html>`, lang);
        const blob = new Blob([html], { type: 'text/html' });
        const url  = URL.createObjectURL(blob);
        const w    = window.open(url, '_blank');
        w.addEventListener('load', () => URL.revokeObjectURL(url), { once: true });
    };

    const escHtml = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

    // ---- Back to contracts list ----
    const backToContracts = () => {
        activeContract = null;
        document.getElementById('purchasing-detail-view').classList.add('hidden');
        document.getElementById('purchasing-contracts-view').classList.remove('hidden');
        loadContracts();
    };

    // ---- Init ----
    let _initialized = false;
    const init = () => {
        // Reload contracts every time the module opens
        loadContracts();

        // Hide create controls for viewers
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const newPanel  = document.getElementById('new-purchasing-panel');
        const toggleBtn = document.querySelector('[onclick*="new-purchasing-panel"]');
        if (newPanel)  newPanel.classList.add('hidden');
        if (toggleBtn) toggleBtn.style.display = canEdit ? '' : 'none';

        if (_initialized) return;
        _initialized = true;

        // Contract form split calc — triggered by amount, currency, or % changes
        const savePctInput    = document.getElementById('np-save-pct');
        const payPctInput     = document.getElementById('np-payable-pct');
        const contractAmount  = document.getElementById('np-monthly-amount');
        const contractCur     = document.getElementById('np-currency');
        if (savePctInput)   savePctInput.addEventListener('input',   () => calcContractSplit('save'));
        if (payPctInput)    payPctInput.addEventListener('input',    () => calcContractSplit('pay'));
        if (contractAmount) contractAmount.addEventListener('input', () => calcContractSplit());
        if (contractCur)    contractCur.addEventListener('change',   () => calcContractSplit());

        // Month form live calc
        const monthAmount  = document.getElementById('pm-monthly-amount');
        const monthSavePct = document.getElementById('pm-save-pct');
        const monthPayPct  = document.getElementById('pm-payable-pct');
        if (monthAmount)  monthAmount.addEventListener('input',  () => calcMonthSplit('save'));
        if (monthSavePct) monthSavePct.addEventListener('input', () => calcMonthSplit('save'));
        if (monthPayPct)  monthPayPct.addEventListener('input',  () => calcMonthSplit('pay'));

        // Default date
        const todayInput = document.getElementById('np-start-date');
        if (todayInput && !todayInput.value) todayInput.value = new Date().toISOString().slice(0, 10);

        calcContractSplit();
    };

    // ---- Public API ----
    return { init, loadContracts, openContract, backToContracts, saveContract, saveMonth, settleMonth, deleteMonth, deleteContract, settleSavings, calcMonthSplit, calcContractSplit, printReport };
})();

// Auto-init when purchasing module is opened
function initPurchasingModule() {
    PurchasingModule.init();
}
