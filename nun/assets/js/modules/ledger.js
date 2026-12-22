// ============================================================
//  ledger.js — Debt and Settlement
// ============================================================

let ledgerData = {
    entries: [],
    names: [],
    balances: {}
};

// Track the currently searched name for each module to enforce isolation
let ledgerSearchState = {
    debt: '',
    settlement: ''
};

window.fetchLedgerData = async function() {
    try {
        const resp = await fetch('api.php?action=get_ledger_data');
        const data = await resp.json();
        if (data.success) {
            ledgerData = data;
            renderLedgerTable('debt');
            renderLedgerTable('settlement');
            // Keep home card stats in sync
            _updateLedgerHomeStats(data.entries || []);
        }
    } catch (e) {
        console.error('Ledger error', e);
    }
}

function _updateLedgerHomeStats(entries) {
    ['debt', 'settlement'].forEach(type => {
        const count = entries.filter(e => e.record_type === type).length;
        const el = document.getElementById(`stat-${type}-entries`);
        if (el) el.textContent = count;
    });
}

// ---- Search/filter for ledger views ----
function setupLedgerSearch(mod) {
    const searchInput = document.getElementById(`${mod}-ledger-search`);
    const suggList    = document.getElementById(`${mod}-ledger-suggestions`);
    if (!searchInput || !suggList) return;

    searchInput.addEventListener('input', () => {
        const val = searchInput.value.toLowerCase().trim();
        
        if (!val) {
            suggList.classList.add('hidden');
            ledgerSearchState[mod] = ''; // clear target
            renderLedgerTable(mod); 
            return;
        }

        const matches = ledgerData.names.filter(n => n.toLowerCase().includes(val));
        if (matches.length > 0) {
            suggList.innerHTML = matches.map(n => {
                const bal = ledgerData.balances[n] || 0;
                return `<li style="display:flex; justify-content:space-between; align-items:center; cursor:pointer;" data-name="${n}">
                    <span>${n}</span>
                    <span style="font-size:0.8rem; font-weight:700; color:${bal > 0 ? '#ef4444' : '#10b981'};">$${bal.toFixed(2)}</span>
                </li>`;
            }).join('');
            suggList.classList.remove('hidden');
        } else {
            suggList.classList.add('hidden');
        }
    });

    searchInput.addEventListener('blur', () => setTimeout(() => suggList.classList.add('hidden'), 200));

    suggList.addEventListener('click', (e) => {
        const li = e.target.closest('li');
        if (li) {
            const name = li.dataset.name;
            searchInput.value = name;
            ledgerSearchState[mod] = name;
            suggList.classList.add('hidden');
            renderLedgerTable(mod);
        }
    });

    // Enter to select exact match
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const val = searchInput.value.toLowerCase().trim();
            const match = ledgerData.names.find(n => n.toLowerCase() === val || n.toLowerCase().includes(val));
            if (match) {
                searchInput.value = match;
                ledgerSearchState[mod] = match;
            }
            suggList.classList.add('hidden');
            renderLedgerTable(mod);
        }
    });
}

// Intercept tab changes to trigger rendering
document.addEventListener('DOMContentLoaded', () => {
    
    // Setup search for ledger views
    setupLedgerSearch('debt');
    setupLedgerSearch('settlement');
    
    // Wire up forms (Only settlement form remains)
    ['settlement'].forEach(mod => {
        const form = document.getElementById(`${mod}-entry-form`);
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = document.getElementById(`${mod}-submit-btn`);
                const origText = btn.textContent;
                btn.disabled = true;
                btn.textContent = 'Saving...';

                let submitData = {
                    id: 'LDG-' + Date.now().toString().slice(-6),
                    record_type: document.getElementById(`${mod}-record-type`).value,
                    date: document.getElementById(`${mod}-date`).value,
                    name: document.getElementById(`${mod}-name`).value.trim(),
                    amount: document.getElementById(`${mod}-amount`) ? document.getElementById(`${mod}-amount`).value : 0, 
                    currency: document.getElementById(`${mod}-currency`).value,
                    exchange_rate: document.getElementById(`${mod}-exchange-rate`).value,
                    invoice: document.getElementById(`${mod}-invoice`).value,
                    note: document.getElementById(`${mod}-note`).value
                };

                try {
                    const resp = await fetch('api.php?action=save_ledger_entry', {
                        method: 'POST', body: JSON.stringify(submitData)
                    });
                    const res = await resp.json();
                    if (res.success) {
                        showToast(t('entry_saved'));
                        form.reset();
                        document.getElementById(`${mod}-date`).value = submitData.date;
                        document.getElementById('settlement-balance-preview').textContent = '';
                        await fetchLedgerData();
                    } else {
                        showToast(t('failed_save') + res.error, true);
                    }
                } catch (err) {
                    showToast(t('server_unreachable'), true);
                } finally {
                    btn.disabled = false;
                    btn.textContent = origText;
                }
            });
        }

        // Suggestions logic for settlement new entry form
        const nameInput = document.getElementById(`${mod}-name`);
        const suggList = document.getElementById(`${mod}-name-suggestions`);
        if (nameInput && suggList) {
            nameInput.addEventListener('input', () => {
                const val = nameInput.value.toLowerCase().trim();
                if (!val) { suggList.classList.add('hidden'); return; }
                const matches = ledgerData.names.filter(n => n.toLowerCase().includes(val));
                if (matches.length > 0) {
                    suggList.innerHTML = matches.map(n => `<li>${n}</li>`).join('');
                    suggList.classList.remove('hidden');
                } else {
                    suggList.classList.add('hidden');
                }
                updateSettlementPreview(nameInput.value.trim());
            });
            nameInput.addEventListener('blur', () => setTimeout(() => suggList.classList.add('hidden'), 200));
            suggList.addEventListener('click', (e) => {
                if (e.target.tagName === 'LI') {
                    nameInput.value = e.target.textContent;
                    suggList.classList.add('hidden');
                    updateSettlementPreview(nameInput.value.trim());
                }
            });
        }
    });

    // Quick Payment Modal
    setupPayModal();

    // Run fetch on load
    fetchLedgerData();
});

function updateSettlementPreview(name) {
    const el = document.getElementById('settlement-balance-preview');
    if (!name || ledgerData.balances[name] === undefined) {
        el.textContent = '';
        return;
    }
    const bal = ledgerData.balances[name];
    el.textContent = `${t('remaining_balance') || 'Remaining Balance'}: $${bal.toFixed(2)}`;
}

// ============================================================
//  Render Ledger Table — Isolated strictly by Company
// ============================================================
function renderLedgerTable(mod) {
    const tbody = document.querySelector(`#${mod}-entries-table tbody`);
    if (!tbody) return;
    
    const colCount = 9; // Date, Invoice, Name, Type, Total, Save 30%, Debt 70%, Note, Actions
    const targetName = ledgerSearchState[mod];

    // Toggle container visibilities
    const actionsEl = document.getElementById(`${mod}-ledger-actions`);
    const balanceEl = document.getElementById(`${mod}-balance-container`);
    
    if (actionsEl) actionsEl.classList.remove('hidden');
    if (balanceEl) balanceEl.classList.remove('hidden');

    // Settlement view shows only settlement entries; Debt view shows only debt entries
    const typeFiltered = ledgerData.entries.filter(e => e.record_type === mod);
    const filtered = targetName ? typeFiltered.filter(e => e.name === targetName) : typeFiltered;

    // Set remaining balance
    const balEl = document.getElementById(`${mod}-balance-total`);
    if (balEl) {
        let totalBalance = 0;
        if (targetName) {
            totalBalance = ledgerData.balances[targetName] || 0;
        } else {
            Object.values(ledgerData.balances).forEach(b => { totalBalance += b; });
        }
        balEl.textContent = `$${totalBalance.toFixed(2)}`;
        balEl.style.color = totalBalance > 0 ? '#ef4444' : '#10b981';
    }

    // Compute totals from ALL filtered entries (shown regardless of page)
    let usdTotalFull = 0, usdTotalSaved = 0, usdTotalDebt = 0, usdTotalSettled = 0;
    filtered.forEach(e => {
        const cur  = e.currency || 'USD';
        const rate = parseFloat(e.exchange_rate) || window.getExchangeRate?.() || 1480;
        const isDebt = e.record_type === 'debt';
        if (isDebt) {
            usdTotalFull    += window.toUSD ? window.toUSD(parseFloat(e.total_amount) || 0, cur, rate) : (parseFloat(e.total_amount) || 0);
            usdTotalSaved   += window.toUSD ? window.toUSD(parseFloat(e.save_amount)  || 0, cur, rate) : (parseFloat(e.save_amount)  || 0);
            usdTotalDebt    += window.toUSD ? window.toUSD(parseFloat(e.payable_amount) || parseFloat(e.amount) || 0, cur, rate) : (parseFloat(e.payable_amount) || parseFloat(e.amount) || 0);
        } else {
            usdTotalSettled += window.toUSD ? window.toUSD(parseFloat(e.amount) || 0, cur, rate) : (parseFloat(e.amount) || 0);
        }
    });

    // Put totals in <tfoot> so they're always visible below the paginated rows
    const displayName = targetName ? `(${targetName})` : '(All Companies)';
    const table = document.getElementById(`${mod}-entries-table`);
    if (table) {
        let tfoot = table.querySelector('tfoot');
        if (!tfoot) { tfoot = document.createElement('tfoot'); table.appendChild(tfoot); }
        if (filtered.length === 0) {
            tfoot.innerHTML = '';
        } else {
            tfoot.innerHTML = `<tr style="background:rgba(249,115,22,.08); font-weight:700; border-top:2px solid var(--accent-color);">
                <td colspan="4" style="text-align:right; padding:0.8rem;">TOTALS ${displayName} (Est USD)</td>
                <td>$${usdTotalFull.toFixed(2)}</td>
                <td style="color:#3b82f6;">$${usdTotalSaved.toFixed(2)}</td>
                <td style="color:#ef4444;">$${usdTotalDebt.toFixed(2)}</td>
                <td colspan="2" style="font-size:0.85rem;">
                    Paid: <span style="color:#10b981;">$${usdTotalSettled.toFixed(2)}</span> |
                    Remaining: <span style="color:#ef4444;">$${(usdTotalDebt - usdTotalSettled).toFixed(2)}</span>
                </td>
            </tr>`;
        }
    }

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align:center; padding:2rem; color:var(--text-secondary);">
            No records found.
        </td></tr>`;
        return;
    }

    // Per-page renderer (data rows only, no totals row)
    function renderSlice(slice) {
        let html = '';
        slice.forEach(e => {
            const isDebt = e.record_type === 'debt';
            const typeStr = isDebt ? 'Debt' : 'Payment';
            const color = isDebt ? '#ef4444' : '#10b981';
            const cur  = e.currency || 'USD';
            const formatMoney = (amt) => cur === 'IQD'
                ? `${Math.round(amt).toLocaleString()} <span style="font-size:0.75rem; color:#888;">IQD</span>`
                : `$${amt.toFixed(2)}`;
            const totalAmt = parseFloat(e.total_amount) || 0;
            const saveAmt  = parseFloat(e.save_amount)  || 0;
            const debtAmt  = parseFloat(e.payable_amount) || parseFloat(e.amount) || 0;
            const showPayBtn = isDebt && currentUserRole !== 'viewer';

            html += `<tr style="border-bottom:1px solid var(--border-color);">
                <td style="white-space:nowrap">${e.entry_date}</td>
                <td style="font-size:0.85rem; color:var(--text-secondary);">${e.invoice || '-'}</td>
                <td><strong>${e.name}</strong></td>
                <td><span style="color:${color}; font-weight:600;">${typeStr}</span></td>
                <td style="font-weight:600;">
                    ${isDebt && totalAmt > 0 ? formatMoney(totalAmt) : (isDebt ? formatMoney(debtAmt) : '-')}
                </td>
                <td style="color:#3b82f6; font-weight:600;">
                    ${isDebt && saveAmt > 0 ? formatMoney(saveAmt) : '-'}
                </td>
                <td style="color:${isDebt ? '#ef4444' : '#10b981'}; font-weight:700;">
                    ${isDebt ? '+' + formatMoney(debtAmt) : '-' + formatMoney(parseFloat(e.amount) || 0)}
                </td>
                <td style="font-size:0.85rem;">${e.note || '-'}</td>
                <td style="text-align:right; white-space:nowrap;">
                    ${currentUserRole !== 'viewer' ? `
                        ${showPayBtn ? `<button class="btn btn-sm" onclick="openPayModal('${e.name}')" style="padding:0.2rem 0.5rem; background:#22c55e; color:#fff; border:none; border-radius:6px; cursor:pointer; margin-right:4px; font-weight:600; font-size:0.75rem;" title="Record Payment">
                            <i class="fa-solid fa-money-bill-wave"></i> Pay
                        </button>` : ''}
                        <button class="action-btn del" onclick="deleteLedgerEntry('${e.id}', '${mod}')" title="Delete">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    ` : '-'}
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;
    }

    Pagination.init(`${mod}-entries-table`, filtered, renderSlice);
}

// ============================================================
// ============================================================
//  Export & Print Functions
// ============================================================
window.exportLedgerExcel = function(mod) {
    const targetName = ledgerSearchState[mod];
    const typeFiltered = ledgerData.entries.filter(e => e.record_type === mod);
    const filtered = targetName ? typeFiltered.filter(e => e.name === targetName) : typeFiltered;
    
    if (filtered.length === 0) {
        showWarnDialog(t('no_data_to_export') || 'No data to export.');
        return;
    }

    let csv = 'Date,Invoice,Company/Name,Action Type,Total Amount,Save 30%,Debt/Payment 70%,Note\n';
    
    filtered.forEach(e => {
        const cur = e.currency || 'USD';
        const typeStr = e.record_type === 'debt' ? 'Debt' : 'Payment';
        const totalAmt = parseFloat(e.total_amount) || parseFloat(e.amount) || 0;
        const saveAmt = parseFloat(e.save_amount) || 0;
        const debtAmt = parseFloat(e.payable_amount) || parseFloat(e.amount) || 0;
        const sign = e.record_type === 'debt' ? '+' : '-';
        
        const f = (amt) => cur === 'IQD' ? `${Math.round(amt)} IQD` : `$${amt.toFixed(2)}`;
        
        csv += `"${e.entry_date}","${e.invoice||''}","${e.name}","${typeStr}","${f(totalAmt)}","${f(saveAmt)}","${sign}${f(debtAmt)}","${e.note||''}"\n`;
    });
    
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }); // BOM for Excel
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    const fileName = targetName ? `Ledger_${targetName}` : `Ledger_All_Companies`;
    link.download = `${fileName}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

window.printLedgerInvoice = function(mod, lang) {
    const targetName = ledgerSearchState[mod];
    const typeFiltered = ledgerData.entries.filter(e => e.record_type === mod);
    const filtered = targetName ? typeFiltered.filter(e => e.name === targetName) : typeFiltered;
    
    if (filtered.length === 0) {
        showWarnDialog(t('no_data_to_print') || 'No data to print.');
        return;
    }
    if (!lang) { showLangPickerDialog(l => printLedgerInvoice(mod, l)); return; }

    let bal = 0;
    if (targetName) {
        bal = ledgerData.balances[targetName] || 0;
    } else {
        Object.values(ledgerData.balances).forEach(b => bal += b);
    }
    
    const issueDate = new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' });
    
    let totalFull = 0, totalSaved = 0, totalDebt = 0, totalPaid = 0;

    const lineRows = filtered.map((e, i) => {
        const isDebt = e.record_type === 'debt';
        const typeStr = isDebt ? 'Debt' : 'Payment';
        const color = isDebt ? '#1a3a8f' : '#10b981';
        
        const cur = e.currency || 'USD';
        const rate = parseFloat(e.exchange_rate) || window.getExchangeRate?.() || 1480;

        const totalAmt = parseFloat(e.total_amount) || parseFloat(e.amount) || 0;
        const saveAmt = parseFloat(e.save_amount) || 0;
        const debtAmt = parseFloat(e.payable_amount) || parseFloat(e.amount) || 0;
        const sign = isDebt ? '+' : '-';

        if (isDebt) {
            totalFull += window.toUSD ? window.toUSD(totalAmt, cur, rate) : totalAmt;
            totalSaved += window.toUSD ? window.toUSD(saveAmt, cur, rate) : saveAmt;
            totalDebt += window.toUSD ? window.toUSD(debtAmt, cur, rate) : debtAmt;
        } else {
            totalPaid += window.toUSD ? window.toUSD(debtAmt, cur, rate) : debtAmt;
        }

        const formatMoney = (amt) => cur === 'IQD' ? `${Math.round(amt).toLocaleString()} <span style="font-size:9px;color:#888;">IQD</span>` : `$${amt.toFixed(2)}`;

        const bg = i % 2 === 0 ? '#fff' : '#f7f9ff';
        return `<tr style="background:${bg}">
            <td>${e.entry_date}<br><small style="color:#888">${e.invoice||'—'}</small></td>
            <td><strong style="color:${color}">${typeStr}</strong><br><small style="color:#666">${e.name}</small></td>
            <td style="text-align:right">${isDebt ? formatMoney(totalAmt) : '—'}</td>
            <td style="text-align:right; color:#3b82f6">${isDebt ? formatMoney(saveAmt) : '—'}</td>
            <td style="text-align:right; font-weight:bold; color:${color}"><bdi dir="ltr">${sign} ${formatMoney(debtAmt)}</bdi></td>
        </tr>`;
    }).join('');

    const displayName = targetName ? targetName : 'All Companies';

    const win = window.open('', '_blank');
    win.document.write(AutoI18n.translateDoc(`<!DOCTYPE html><html lang="en"><head>
    <meta charset="UTF-8"><title>Ledger Statement — ${displayName}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css">
    <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Inter',sans-serif;background:#fff;color:#1a2540;font-size:13px;line-height:1.5;position:relative;overflow-x:hidden}
    .page{position:relative;z-index:1;max-width:760px;margin:0 auto;padding:60px 56px}
    .inv-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:40px}
    .inv-title{font-size:42px;font-weight:900;color:#1a2540;letter-spacing:-1px;text-transform:uppercase;line-height:1}
    .co-block{text-align:right}
    .co-name{font-size:16px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
    .inv-meta{display:flex;justify-content:space-between;margin-bottom:36px}
    .label-sm{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:8px}
    .client-name{font-size:18px;font-weight:800;color:#1a2540;text-transform:uppercase}
    .inv-numbers{text-align:right;font-size:13px;color:#4a5d75}
    .inv-numbers strong{color:#1a2540;font-weight:700}
    table{width:100%;border-collapse:collapse;margin-bottom:10px}
    thead tr{background:#1a3a8f;color:#fff}
    thead th{padding:11px 14px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.1em}
    tbody td{padding:10px 14px;border-bottom:1px solid #edf1f8;font-size:12px;color:#2d3a5e;vertical-align:top}
    .tot-wrap{display:flex;justify-content:flex-end;margin-bottom:32px;margin-top:20px}
    .tot-box{min-width:300px}
    .tot-row{display:flex;justify-content:space-between;padding:6px 14px;font-size:12.5px;color:#4a5d75}
    .tot-row.grand{background:#1a3a8f;color:#fff;padding:12px 14px;border-radius:8px;font-weight:700;font-size:16px;margin-top:4px}
    .inv-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:24px}
    @media print{@page{margin:0;size:A4}body,thead tr,.grand{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body>
    <div class="page">
        <div class="inv-top">
            <div class="inv-title">${lang === 'en' ? 'Financial<br>Statement' : 'Financial Statement'}</div>
            <div class="co-block">
                <img src="../assets/img/logo.jpg" style="width:80px; height:auto; display:block; margin:0 0 8px; margin-inline-start:auto;" alt="Logo">
                <div class="co-name">NUN Company</div>
                <div style="font-size:10px;color:#7a91b0;text-transform:uppercase;">Ready Mix Concrete</div>
            </div>
        </div>
        <div class="inv-meta">
            <div>
                <div class="label-sm">Statement For:</div>
                <div class="client-name">${displayName}</div>
                <div style="font-size:12px; color:#4a5d75; margin-top:8px;">${filtered.length} Records</div>
            </div>
            <div class="inv-numbers">
                <strong>Statement Date:</strong> ${issueDate}<br>
            </div>
        </div>
        <table>
            <thead><tr><th>Date / Invoice</th><th>Record Type</th><th style="text-align:right">Total</th><th style="text-align:right">Save 30%</th><th style="text-align:right">Debt / Payment 70%</th></tr></thead>
            <tbody>${lineRows}</tbody>
        </table>
        <div class="tot-wrap"><div class="tot-box">
            <div class="tot-row"><span>Total Debt Generated (Est USD)</span><span style="color:#ef4444">$${totalDebt.toFixed(2)}</span></div>
            <div class="tot-row"><span>Total Payments Made (Est USD)</span><span style="color:#10b981">$${totalPaid.toFixed(2)}</span></div>
            <div class="tot-row grand" style="background:${bal > 0 ? '#ef4444' : '#10b981'}"><span>REMAINING BALANCE</span><span>$${bal.toFixed(2)}</span></div>
        </div></div>
        <div class="inv-footer">
            <div>
                <div class="label-sm">Generated by</div>
                <div style="font-size:12px;color:#4a5d75">LogisticsPro System</div>
            </div>
        </div>
    </div>
    <script>setTimeout(() => window.print(), 700);<\/script>
    </body></html>`, lang));
    win.document.close();
};

// ============================================================
//  Quick Payment Modal
// ============================================================
function setupPayModal() {
    const backdrop = document.getElementById('pay-modal-backdrop');
    const cancelBtn = document.getElementById('pay-modal-cancel');
    const confirmBtn = document.getElementById('pay-modal-confirm');
    if (!backdrop) return;

    cancelBtn?.addEventListener('click', closePayModal);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closePayModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && backdrop.style.display !== 'none') closePayModal(); });

    confirmBtn?.addEventListener('click', submitPayment);
}

window.openPayModal = function(name) {
    const backdrop = document.getElementById('pay-modal-backdrop');
    const nameEl = document.getElementById('pay-modal-name');
    const balInfo = document.getElementById('pay-modal-balance-info');
    const amountEl = document.getElementById('pay-modal-amount');

    nameEl.textContent = name;
    backdrop.dataset.name = name;

    const bal = ledgerData.balances[name] || 0;
    balInfo.innerHTML = `Current Balance: <strong style="color:#ef4444;">$${bal.toFixed(2)}</strong>`;

    amountEl.value = '';
    document.getElementById('pay-modal-currency').value = 'USD';
    const rateEl = document.getElementById('pay-modal-exchange-rate');
    if (rateEl) rateEl.value = '';
    document.getElementById('pay-modal-invoice').value = '';
    document.getElementById('pay-modal-note').value = '';

    backdrop.style.display = '';
    backdrop.classList.add('active');
    setTimeout(() => amountEl.focus(), 100);
};

function closePayModal() {
    const backdrop = document.getElementById('pay-modal-backdrop');
    backdrop.classList.remove('active');
    setTimeout(() => backdrop.style.display = 'none', 300);
}

async function submitPayment() {
    const backdrop = document.getElementById('pay-modal-backdrop');
    const name     = backdrop.dataset.name;
    const amount   = parseFloat(document.getElementById('pay-modal-amount').value);
    const currency = document.getElementById('pay-modal-currency').value;
    const invoice  = document.getElementById('pay-modal-invoice').value.trim();
    const note     = document.getElementById('pay-modal-note').value.trim();

    if (!amount || amount <= 0) {
        showWarnDialog(t('valid_amount_required') || 'Please enter a valid amount.', 'warn');
        return;
    }

    const confirmBtn = document.getElementById('pay-modal-confirm');
    confirmBtn.disabled = true;
    confirmBtn.textContent = t('saving_label') || 'Saving…';

    const paymentData = {
        id: 'SET-' + Date.now().toString().slice(-6),
        record_type: 'settlement',
        date: localDateStr(new Date()),
        name: name,
        amount: amount,
        currency: currency,
        exchange_rate: document.getElementById('pay-modal-exchange-rate')?.value || window.getExchangeRate?.() || 1480,
        invoice: invoice,
        note: note || 'Payment'
    };

    try {
        const resp = await fetch('api.php?action=save_ledger_entry', {
            method: 'POST', body: JSON.stringify(paymentData)
        });
        const res = await resp.json();
        if (res.success) {
            closePayModal();
            showToast('<i class="fa-solid fa-check"></i> Payment of $' + amount.toFixed(2) + ' recorded for ' + name);
            await fetchLedgerData();
        } else {
            showWarnDialog((t('failed_save_payment') || 'Failed to save payment: ') + (res.error || ''), 'danger');
        }
    } catch (err) {
        showWarnDialog(t('server_unreachable') || 'Server unreachable. Please try again.', 'danger');
    } finally {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = '<i class="fa-solid fa-money-bill-wave"></i> Pay';
    }
}

// ============================================================
//  Debt Overview — aggregates Gasoline, Construction, Purchasing
// ============================================================
window.fetchDebtOverview = async function() {
    const tbody = document.getElementById('debt-overview-tbody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-secondary);">Loading...</td></tr>`;
    try {
        const resp = await fetch('api.php?action=get_debt_overview');
        const data = await resp.json();
        if (data.success) renderDebtOverview(data.debts);
        else if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;color:#ef4444;">Error: ${data.error}</td></tr>`;
    } catch (e) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;color:#ef4444;">Server unreachable.</td></tr>`;
    }
};

function renderDebtOverview(debts) {
    const tbody = document.getElementById('debt-overview-tbody');
    const totalsEl = document.getElementById('debt-overview-totals');
    if (!tbody) return;

    if (!debts || debts.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:#10b981;font-weight:600;">No outstanding debts found.</td></tr>`;
        if (totalsEl) totalsEl.style.display = 'none';
        return;
    }

    const sourceColors = { Gasoline: '#f59e0b', Construction: '#3b82f6', Purchasing: '#8b5cf6' };
    const totals = {
        Gasoline:     { usd: 0, iqd: 0 },
        Construction: { usd: 0, iqd: 0 },
        Purchasing:   { usd: 0, iqd: 0 }
    };

    const rows = debts.map(d => {
        const iqd = Math.round(parseFloat(d.balance_iqd) || 0);
        const usd = parseFloat(d.balance_usd) || 0;
        if (totals[d.source]) {
            totals[d.source].usd += usd;
            totals[d.source].iqd += iqd;
        }
        const color = sourceColors[d.source] || '#ef4444';
        const sid = CSS.escape ? d.id : d.id.replace(/[^a-zA-Z0-9_-]/g, '_');
        return `<tr style="border-bottom:1px solid var(--border-color);">
            <td><span style="background:${color}22;color:${color};font-weight:700;padding:0.2rem 0.6rem;border-radius:999px;font-size:0.8rem;">${d.source}</span></td>
            <td><strong>${d.name || '-'}</strong></td>
            <td style="color:var(--text-secondary);font-size:0.875rem;">${d.project || '-'}</td>
            <td style="text-align:right;font-weight:700;color:#ef4444;">${iqd.toLocaleString()} <span style="font-size:0.75rem;color:#aaa;">IQD</span></td>
            <td style="text-align:right;font-weight:700;color:#ef4444;">$${usd.toFixed(2)}</td>
            <td style="text-align:right;">
                <button onclick="goToDebtSource('${d.source}','${d.id}')" style="padding:0.2rem 0.7rem;background:#3b82f6;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;font-size:0.78rem;">
                    <i class="fa-solid fa-arrow-right"></i> View
                </button>
            </td>
        </tr>`;
    }).join('');

    const grandUsd = totals.Gasoline.usd + totals.Construction.usd + totals.Purchasing.usd;
    const grandIqd = totals.Gasoline.iqd + totals.Construction.iqd + totals.Purchasing.iqd;

    tbody.innerHTML = rows + `<tr style="background:rgba(239,68,68,.08);font-weight:700;border-top:2px solid #ef4444;">
        <td colspan="3" style="text-align:right;padding:0.8rem;">TOTAL OUTSTANDING</td>
        <td style="text-align:right;color:#ef4444;">${grandIqd.toLocaleString()} <span style="font-size:0.75rem;">IQD</span></td>
        <td style="text-align:right;color:#ef4444;font-size:1.05rem;">$${grandUsd.toFixed(2)}</td>
        <td></td>
    </tr>`;

    if (totalsEl) {
        totalsEl.style.display = '';
        const set = (idUsd, idIqd, data) => {
            const el = document.getElementById(idUsd);
            const elI = document.getElementById(idIqd);
            if (el) el.textContent = '$' + data.usd.toFixed(2);
            if (elI) elI.textContent = Math.round(data.iqd).toLocaleString() + ' IQD';
        };
        set('ov-gasoline-total',     'ov-gasoline-iqd',     totals.Gasoline);
        set('ov-construction-total', 'ov-construction-iqd', totals.Construction);
        set('ov-purchasing-total',   'ov-purchasing-iqd',   totals.Purchasing);
        const gEl = document.getElementById('ov-grand-total');
        const gI  = document.getElementById('ov-grand-iqd');
        if (gEl) gEl.textContent = '$' + grandUsd.toFixed(2);
        if (gI)  gI.textContent  = grandIqd.toLocaleString() + ' IQD';
    }
}

// ============================================================
//  Navigate to debt source module and open the specific record
// ============================================================
window.goToDebtSource = async function(source, id) {
    if (source === 'Gasoline') {
        if (typeof GasolineModule === 'undefined') return;
        await GasolineModule.init();
        GasolineModule.openPayments(id);
    } else if (source === 'Construction') {
        if (typeof ContractionModule === 'undefined') return;
        showView('contraction-module');
        updateSidebarNav('contraction-module');
        await ContractionModule.loadContracts();
        ContractionModule.openContract(id);
    } else if (source === 'Purchasing') {
        if (typeof PurchasingModule === 'undefined') return;
        showView('purchasing-module');
        updateSidebarNav('purchasing-module');
        await PurchasingModule.loadContracts();
        PurchasingModule.openContract(id);
    }
};

// ============================================================
//  Debt Settle Modal
// ============================================================
window.openDebtSettle = function(d) {
    const backdrop = document.getElementById('debt-settle-backdrop');
    if (!backdrop) return;

    backdrop.dataset.source = d.source;
    backdrop.dataset.id     = d.id;
    backdrop.dataset.rate   = d.exchange_rate;

    const colors = { Gasoline: '#f59e0b', Construction: '#3b82f6', Purchasing: '#8b5cf6' };
    const color  = colors[d.source] || '#ef4444';
    const badge  = document.getElementById('ds-source-badge');
    if (badge) { badge.textContent = d.source; badge.style.background = color + '22'; badge.style.color = color; }
    const nm = document.getElementById('ds-name');
    if (nm) nm.textContent = (d.name || '') + (d.project ? ' — ' + d.project : '');
    const info = document.getElementById('ds-balance-info');
    if (info) info.innerHTML = `Outstanding: <strong style="color:#ef4444;">${Math.round(d.balance_iqd).toLocaleString()} IQD</strong> &nbsp;≈&nbsp; <strong style="color:#ef4444;">$${parseFloat(d.balance_usd).toFixed(2)}</strong>`;

    document.getElementById('ds-amount').value = '';
    document.getElementById('ds-currency').value = d.currency || 'IQD';
    document.getElementById('ds-exchange-rate').value = d.exchange_rate || '';
    document.getElementById('ds-note').value = '';

    backdrop.style.display = '';
    backdrop.classList.add('active');
    setTimeout(() => document.getElementById('ds-amount').focus(), 100);
};

function closeDebtSettle() {
    const backdrop = document.getElementById('debt-settle-backdrop');
    if (!backdrop) return;
    backdrop.classList.remove('active');
    setTimeout(() => backdrop.style.display = 'none', 300);
}

async function submitDebtSettle() {
    const backdrop = document.getElementById('debt-settle-backdrop');
    const source   = backdrop.dataset.source;
    const id       = backdrop.dataset.id;
    const amount   = parseFloat(document.getElementById('ds-amount').value);
    const currency = document.getElementById('ds-currency').value;
    const rate     = parseFloat(document.getElementById('ds-exchange-rate').value) || parseFloat(backdrop.dataset.rate) || 1480;
    const note     = document.getElementById('ds-note').value.trim() || 'Settlement';

    if (!amount || amount <= 0) { showWarnDialog(t('valid_amount_required') || 'Please enter a valid amount.', 'warn'); return; }

    const btn = document.getElementById('ds-confirm');
    btn.disabled = true; btn.textContent = t('saving_label') || 'Saving…';

    let action, body;
    const uid = 'S' + Date.now().toString().slice(-10);

    if (source === 'Gasoline') {
        action = 'save_gasoline_payment';
        body = { id: uid, entry_id: id, date: localDateStr(new Date()), amount, currency, exchange_rate: rate, note };
    } else if (source === 'Construction') {
        action = 'save_payment';
        const amtIqd = currency === 'USD' ? amount * rate : amount;
        body = { id: uid, contract_id: id, entry_date: localDateStr(new Date()), amount_local: amount, currency, exchange_rate: rate, amount_iqd: amtIqd, pay_type: 'cash', note };
    } else if (source === 'Purchasing') {
        action = 'settle_purchasing_savings';
        body = { contract_id: id };
    }

    // Normalise amount to USD for the ledger settlement record
    const amountUsd = currency === 'IQD' ? amount / rate : amount;
    const nameLabel = document.getElementById('ds-name')?.textContent || '';

    try {
        const resp = await fetch(`api.php?action=${action}`, { method: 'POST', body: JSON.stringify(body) });
        const res  = await resp.json();
        if (res.success) {
            // Also record in financial_ledger so it appears in the Settlement section
            const ledgerEntry = {
                id: 'SET-' + Date.now().toString().slice(-8),
                record_type: 'settlement',
                date: localDateStr(new Date()),
                name: nameLabel.split(' — ')[0].trim(),
                amount: amountUsd,
                currency,
                exchange_rate: rate,
                note: `[${source}] ${note}`
            };
            await fetch('api.php?action=save_ledger_entry', { method: 'POST', body: JSON.stringify(ledgerEntry) });

            closeDebtSettle();
            showToast('<i class="fa-solid fa-check"></i> Settlement recorded for ' + nameLabel);
            await Promise.all([fetchDebtOverview(), fetchLedgerData()]);
        } else {
            showWarnDialog((t('failed_save_payment') || 'Failed: ') + (res.error || (t('unknown_name') || 'Unknown error')), 'danger');
        }
    } catch (e) {
        showWarnDialog(t('server_unreachable') || 'Server unreachable.', 'danger');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Confirm Settlement';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const backdrop = document.getElementById('debt-settle-backdrop');
    if (!backdrop) return;
    document.getElementById('ds-cancel')?.addEventListener('click', closeDebtSettle);
    document.getElementById('ds-confirm')?.addEventListener('click', submitDebtSettle);
    backdrop.addEventListener('click', e => { if (e.target === backdrop) closeDebtSettle(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && backdrop.style.display !== 'none') closeDebtSettle(); });
});

window.deleteLedgerEntry = async function(id, mod) {
    showConfirmDialog(t('confirm_delete'), async () => {
        try {
            const resp = await fetch('api.php?action=delete_ledger_entry', {
                method: 'POST', body: JSON.stringify({id})
            });
            const data = await resp.json();
            if (data.success) {
                showToast(t('entry_updated'));
                await fetchLedgerData();
            } else {
                showToast(t('failed_delete'), true);
            }
        } catch {
            showToast(t('server_unreachable'), true);
        }
    });
};
