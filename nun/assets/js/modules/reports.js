// ============================================================
//  reports.js — Daily/weekly/monthly/names report rendering + edit/delete
// ============================================================

// getEffectivePeriod removed as we use simple date filters now
const rateInput = document.getElementById('exchange-rate-input');

function renderModuleReport(mod) {
    if (mod === 'gasoline') {
        renderGasolineReport();
        return;
    }
    const state = moduleState[mod];
    const entries = state.entries;
    const reportMode = state.reportMode;
    const today = new Date();
    const rate = getExchangeRate();
    const isT = mod === 'transport';
    const isA = mod === 'additives';
    const isC = mod === 'cemet';

    const tablePrefix = isT ? 'entries' : (isA ? 'additives-entries' : (isC ? 'cemet-entries' : 'stone-entries'));
    const headPrefix = isT ? 'table' : (isA ? 'additives-table' : (isC ? 'cemet-table' : 'stone-table'));
    const totalElId = isT ? 'report-total' : (isA ? 'additives-report-total' : (isC ? 'cemet-report-total' : 'stone-report-total'));
    const totalIqdElId = isT ? 'report-total-iqd' : (isA ? 'additives-report-total-iqd' : (isC ? 'cemet-report-total-iqd' : 'stone-report-total-iqd'));
    const qtyElId = isT ? 'report-qty' : (isA ? 'additives-report-qty' : (isC ? 'cemet-report-qty' : 'stone-report-qty'));
    const searchElId = isT ? 'search-input' : (isA ? 'additives-search' : (isC ? 'cemet-search' : 'stone-search'));
    const selectorElId = isT ? 'name-selector' : (isA ? 'additives-name-selector' : (isC ? 'cemet-name-selector' : 'stone-name-selector'));
    const dateFromId = isT ? 'transport-date-from' : (isA ? 'additives-date-from' : (isC ? 'cemet-date-from' : 'stone-date-from'));
    const dateToId = isT ? 'transport-date-to' : (isA ? 'additives-date-to' : (isC ? 'cemet-date-to' : 'stone-date-to'));
    const titleElId = isT ? 'report-title' : (isA ? 'additives-report-title' : (isC ? 'cemet-report-title' : 'stone-report-title'));

    const tbodyEl = document.querySelector(`#${tablePrefix}-table tbody`);
    const theadEl = document.getElementById(`${headPrefix}-head`);
    const totalEl = document.getElementById(totalElId);
    const totalIqdEl = document.getElementById(totalIqdElId);
    const qtyEl = document.getElementById(qtyElId);
    const searchEl = document.getElementById(searchElId);
    const selectorEl = document.getElementById(selectorElId);

    if (!tbodyEl) return;

    const searchQuery = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const selectedName = selectorEl ? selectorEl.value : '';
    const currentWeek = getWeekNumber(today);
    let totalUSD = 0, qtyAcc = 0;
    tbodyEl.innerHTML = '';

    const dateFromEl = document.getElementById(dateFromId);
    const dateToEl = document.getElementById(dateToId);
    const dateFrom = dateFromEl ? dateFromEl.value : '';
    const dateTo = dateToEl ? dateToEl.value : '';

    // Supplier filter — restrict to active supplier file when one is selected
    const _companyFilter = (typeof MaterialFinance !== 'undefined') ? MaterialFinance.getActiveCompanyFilter(mod) : null;

    if (theadEl) theadEl.innerHTML = `<tr>
        <th>${t('id')}</th><th>${t('date')}</th><th>${t('name')}</th>
        <th>${t('company')}</th>
        <th>${t('transporter')}</th><th>${t('qty_price')}</th><th>${t('total')}</th>
        <th style="width:80px;text-align:center">${t('actions')}</th>
    </tr>`;

    const filtered = entries.filter(e => {
        const ds = (e.entry_date || '').slice(0, 10);
        if (_companyFilter && (e.name || '').trim() !== _companyFilter.trim()) return false;
        if (dateFrom && ds < dateFrom) return false;
        if (dateTo && ds > dateTo) return false;

        if (searchQuery) {
            const s = `${e.name} ${e.invoice} ${e.transporter_name} ${e.plate_no} ${e.location} ${e.company} ${e.id}`.toLowerCase();
            if (!s.includes(searchQuery)) return false;
        }
        return true;
    });

    const titleEl = document.getElementById(titleElId);
    if (titleEl) {
        const supplierPrefix = _companyFilter ? `[${_companyFilter}] ` : '';
        if (dateFrom && dateTo) titleEl.textContent = `${supplierPrefix}${t('reports') || 'Reports'} (${dateFrom} to ${dateTo})`;
        else if (dateFrom) titleEl.textContent = `${supplierPrefix}${t('reports') || 'Reports'} (${dateFrom} onwards)`;
        else if (dateTo) titleEl.textContent = `${supplierPrefix}${t('reports') || 'Reports'} (up to ${dateTo})`;
        else titleEl.textContent = _companyFilter ? `${supplierPrefix}Transaction History` : (t('reports') || 'Transaction History');
    }

    const isBaghdad = window.location.pathname.includes('/baghdad/');
    const totalUnit = (mod === 'stone' && isBaghdad) ? 'meters' : t('tons');

    // Compute totals from ALL filtered (not just current page)
    filtered.forEach(entry => {
        const cur = entry.currency || 'USD';
        const entryRate = parseFloat(entry.exchange_rate) || rate;
        totalUSD += toUSD(parseFloat(entry.total), cur, entryRate);
        qtyAcc += parseFloat(entry.quantity);
    });
    if (totalEl) totalEl.textContent = `$${totalUSD.toFixed(2)} USD`;
    if (totalIqdEl) totalIqdEl.textContent = `≈ ${formatIQD(totalUSD * rate)}`;
    if (qtyEl) qtyEl.textContent = `${qtyAcc.toFixed(2)} ${totalUnit}`;

    // Per-page renderer (10 rows per page)
    function renderSlice(slice) {
        tbodyEl.innerHTML = '';
        if (!slice.length) {
            tbodyEl.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem">${t('no_entries')}</td></tr>`;
            return;
        }
        let lastDateStr = null;
        slice.forEach(entry => {
            const cur = entry.currency || 'USD';
            const entryRate = parseFloat(entry.exchange_rate) || rate;
            const total = parseFloat(entry.total);
            const qty = parseFloat(entry.quantity);
            const price = parseFloat(entry.price);

            const ds = (entry.entry_date || '').slice(0, 10);
            if (ds !== lastDateStr) {
                lastDateStr = ds;
                const sep = document.createElement('tr');
                sep.className = 'date-group-row';
                sep.innerHTML = `<td colspan="8"><i class="fa-regular fa-calendar-days"></i> ${ds}</td>`;
                tbodyEl.appendChild(sep);
            }

            const priceDisplay = cur === 'USD'
                ? `$${price.toFixed(2)} <span class="cur-tag">USD</span><br><small class="iqd-badge">${formatIQD(price * entryRate)}</small>`
                : `${formatIQD(price)}<br><small class="iqd-badge">$${(price / entryRate).toFixed(2)} USD</small>`;
            const totalDisplay = cur === 'USD'
                ? `<strong>$${total.toFixed(2)} USD</strong><br><small class="iqd-badge">${formatIQD(total * entryRate)}</small>`
                : `<strong>${formatIQD(total)}</strong><br><small class="iqd-badge">$${(total / entryRate).toFixed(2)} USD</small>`;
            const rateNote = `<span class="rate-note" title="Rate locked at entry time">@ ${entryRate.toLocaleString()} IQD/$</span>`;
            const editBtn = currentUserRole !== 'viewer' ? `<button class="action-btn" title="Edit" onclick="editEntry('${entry.id}','${mod}')"><i class="fa-solid fa-pencil"></i></button>` : '';
            const deleteBtn = currentUserRole !== 'viewer' ? `<button class="action-btn del" title="Delete" onclick="deleteEntry('${entry.id}','${mod}')"><i class="fa-solid fa-trash"></i></button>` : '';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${entry.invoice}</strong><br><small class="muted-id">${entry.id}</small>
                ${entry.note ? `<br><small style="color:var(--text-secondary);font-style:italic;">${entry.note}</small>` : ''}</td>
                <td>${entry.entry_date}</td>
                <td>${entry.name}</td>
                <td><strong>${entry.company || '—'}</strong></td>
                <td>${entry.transporter_name}<br><small>${entry.plate_no}</small><br><small>${entry.location}</small></td>
                <td>${t('qty')} ${qty}<br>${priceDisplay}<br>${rateNote}</td>
                <td>${totalDisplay}</td>
                <td style="text-align:center">${editBtn}${deleteBtn}${currentUserRole === 'viewer' ? '—' : ''}</td>
            `;
            tbodyEl.appendChild(tr);
        });
    }

    if (!filtered.length) {
        renderSlice([]);
    } else {
        Pagination.init(`${tablePrefix}-table`, filtered, renderSlice);
    }
}

// ---- Edit & Delete ----
window.editEntry = function (id, mod) {
    if (mod === 'gasoline') {
        const gEntry = moduleState.gasoline.entries.find(e => e.id === id);
        if (!gEntry) return;
        document.getElementById('gasoline-date').value = gEntry.entry_date;
        document.getElementById('gasoline-name').value = gEntry.name;
        document.getElementById('gasoline-litter').value = gEntry.litter;
        document.getElementById('gasoline-invoice').value = gEntry.invoice;
        document.getElementById('gasoline-note').value = gEntry.note || '';
        moduleState.gasoline.editingId = id;
        document.getElementById('gasoline-submit-btn').textContent = t('update_entry');
        activateModuleTab('gasoline', 'gasoline-entry');
        window.scrollTo(0, 0);
        return;
    }

    const entry = moduleState[mod].entries.find(e => e.id === id);
    if (!entry) return;

    const f = mod === 'transport'
        ? {
            date: 'date', name: 'name', price: 'price', cur: 'currency', qty: 'quantity',
            trans: 'transporter_name', plate: 'plate_no', loc: 'location', co: 'company', inv: 'invoice', note: 'note', btn: 'submit-btn-entry'
        }
        : mod === 'additives'
            ? {
                date: 'additives-date', name: 'additives-name', price: 'additives-price', cur: 'additives-currency', qty: 'additives-quantity',
                trans: 'additives-transporter', plate: 'additives-plate', loc: 'additives-location', co: 'additives-company', inv: 'additives-invoice', note: 'additives-note', btn: 'additives-submit-btn'
            }
            : mod === 'cemet'
                ? {
                    date: 'cemet-date', name: 'cemet-name', price: 'cemet-price', cur: 'cemet-currency', qty: 'cemet-quantity',
                    trans: 'cemet-transporter', plate: 'cemet-plate', loc: 'cemet-location', co: 'cemet-company', inv: 'cemet-invoice', note: 'cemet-note', btn: 'cemet-submit-btn'
                }
                : {
                    date: 'stone-date', name: 'stone-name', price: 'stone-price', cur: 'stone-currency', qty: 'stone-quantity',
                    trans: 'stone-transporter', plate: 'stone-plate', loc: 'stone-location', co: 'stone-company', inv: 'stone-invoice', note: 'stone-note', btn: 'stone-submit-btn'
                };

    document.getElementById(f.date).value = entry.entry_date;
    document.getElementById(f.name).value = entry.name;
    document.getElementById(f.price).value = entry.price;
    document.getElementById(f.cur).value = entry.currency || 'USD';
    document.getElementById(f.qty).value = entry.quantity;
    document.getElementById(f.trans).value = entry.transporter_name;
    document.getElementById(f.plate).value = entry.plate_no;
    document.getElementById(f.loc).value = entry.location;
    document.getElementById(f.co).value = entry.company;
    document.getElementById(f.inv).value = entry.invoice;
    if (document.getElementById(f.note)) document.getElementById(f.note).value = entry.note || '';
    moduleState[mod].editingId = id;
    document.getElementById(f.btn).textContent = t('update_entry');

    if (entry.exchange_rate) {
        if (rateInput) rateInput.value = parseFloat(entry.exchange_rate);
        localStorage.setItem('iqd_rate', parseFloat(entry.exchange_rate));
    }
    activateModuleTab(mod, `${mod}-entry`);
    window.scrollTo(0, 0);
};

window.deleteEntry = function (id, mod) {
    showConfirmDialog(
        t('confirm_delete') || 'Are you sure you want to delete this entry?',
        async () => {
            const resp = await fetch(`api.php?action=delete_entry&table=${mod}`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id })
            });
            const data = await resp.json();
            if (data.success) fetchModuleData(mod);
            else showWarnDialog(t('failed_delete') || 'Failed to delete entry.', 'danger');
        }
    );
};

// ============================================================
//  printReport(mod) — Premium report print (same design as invoice)
// ============================================================
window.printReport = function (mod, lang) {
    if (!lang) { showLangPickerDialog(l => printReport(mod, l)); return; }
    if (mod === 'gasoline') {
        printGasolineReport(lang);
        return;
    }
    const state = moduleState[mod];
    const entries = state.entries;
    const reportMode = state.reportMode;
    const today = new Date();
    const rate = getExchangeRate();
    const isT = mod === 'transport';
    const isA = mod === 'additives';
    const isC = mod === 'cemet';
    const dateFromEl = document.getElementById(isT ? 'transport-date-from' : (isA ? 'additives-date-from' : (isC ? 'cemet-date-from' : 'stone-date-from')));
    const dateToEl = document.getElementById(isT ? 'transport-date-to' : (isA ? 'additives-date-to' : (isC ? 'cemet-date-to' : 'stone-date-to')));
    const dateFrom = dateFromEl ? dateFromEl.value : '';
    const dateTo = dateToEl ? dateToEl.value : '';

    // ---- Re-apply same filter logic as renderModuleReport ----
    const searchEl = document.getElementById(isT ? 'search-input' : (isA ? 'additives-search' : (isC ? 'cemet-search' : 'stone-search')));
    const searchQuery = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const _companyFilter2 = (typeof MaterialFinance !== 'undefined') ? MaterialFinance.getActiveCompanyFilter(mod) : null;

    const filtered = entries.filter(e => {
        const ds = (e.entry_date || '').slice(0, 10);
        if (_companyFilter2 && (e.name || '').trim() !== _companyFilter2.trim()) return false;
        if (dateFrom && ds < dateFrom) return false;
        if (dateTo && ds > dateTo) return false;

        if (searchQuery) {
            const s = `${e.name} ${e.invoice} ${e.transporter_name} ${e.plate_no} ${e.location} ${e.company} ${e.id}`.toLowerCase();
            if (!s.includes(searchQuery)) return false;
        }
        return true;
    });

    // ---- Totals ----
    let totalUSD = 0, totalQty = 0;
    filtered.forEach(e => {
        const r = parseFloat(e.exchange_rate || rate) || rate;
        const amt = parseFloat(e.total || 0);
        const qty = parseFloat(e.quantity || 0);
        totalUSD += toUSD(amt, e.currency || 'USD', r);
        totalQty += qty;
    });
    const totalIQD = Math.round(totalUSD * rate).toLocaleString();
    const printDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
    const modeName = tIn('report_label', lang);
    const modIcon = isT ? '<i class="fa-solid fa-truck"></i>' : (isA ? '<i class="fa-solid fa-flask-vial"></i>' : (isC ? '<i class="fa-solid fa-industry"></i>' : '<i class="fa-solid fa-cubes"></i>'));
    const modLabel = tIn(isT ? 'general_transport' : (isA ? 'additives' : (isC ? 'cemet' : 'crushed_stone')), lang);
    const isBaghdad = window.location.pathname.includes('/baghdad/');
    const logoUrl = '../assets/img/logo.jpg';
    const unitPrint = (mod === 'stone' && isBaghdad) ? 'meters' : 'tons';
    const unitShort = lang === 'en' ? unitPrint.charAt(0) : unitPrint;   // only the full word is translated

    let periodLabel = tIn('overall_report', lang);
    if (dateFrom && dateTo) periodLabel = `${dateFrom} — ${dateTo}`;
    else if (dateFrom) periodLabel = `${dateFrom} ${tIn('report_onwards', lang)}`;
    else if (dateTo) periodLabel = `${tIn('report_up_to', lang)} ${dateTo}`;

    // ---- Build rows ----
    let rowsHtml = '';
    let thHtml = '';

    if (reportMode === 'names') {
        const aggs = {};
        filtered.forEach(e => {
            const nm = e.name || tIn('unknown_name', lang);
            if (!aggs[nm]) aggs[nm] = { name: nm, qty: 0, usd: 0 };
            const r = parseFloat(e.exchange_rate) || rate;
            aggs[nm].qty += parseFloat(e.quantity || 0);
            aggs[nm].usd += toUSD(parseFloat(e.total || 0), e.currency || 'USD', r);
        });
        const arr = Object.values(aggs).sort((a, b) => b.usd - a.usd);

        thHtml = `<tr><th>Name</th><th style="text-align:center">Total Quantity</th><th style="text-align:right">Total Revenue</th></tr>`;
        rowsHtml = arr.map((a, i) => {
            const bg = i % 2 === 0 ? '#ffffff' : '#f7f9ff';
            const iqdVal = Math.round(a.usd * rate).toLocaleString();
            return `<tr style="background:${bg}">
                <td><strong>${a.name}</strong></td>
                <td style="text-align:center">${a.qty.toFixed(2)} ${unitShort}</td>
                <td style="text-align:right"><strong>$${a.usd.toFixed(2)}</strong><br><small style="color:#f59e0b">${iqdVal} IQD</small></td>
            </tr>`;
        }).join('');
    } else {
        thHtml = `<tr>
            <th>Invoice</th><th>Date</th><th>Name</th><th>Company</th>
            <th>Transporter</th><th style="text-align:center">Qty</th><th style="text-align:right">Total</th>
        </tr>`;

        let lastDate = '';
        rowsHtml = filtered.map((e, i) => {
            const cur = e.currency || 'USD';
            const r = parseFloat(e.exchange_rate) || rate;
            const total = parseFloat(e.total);
            const qty = parseFloat(e.quantity);
            const price = parseFloat(e.price);
            const usdVal = toUSD(total, cur, r);
            const iqdVal = Math.round(usdVal * r).toLocaleString();
            const priceStr = cur === 'USD' ? `$${price.toFixed(2)} USD` : `${Math.round(price).toLocaleString()} IQD`;
            const bg = i % 2 === 0 ? '#ffffff' : '#f7f9ff';

            let separator = '';
            const ds = (e.entry_date || '').slice(0, 10);
            if (ds !== lastDate && reportMode !== 'daily') {
                lastDate = ds;
                separator = `<tr style="background:#edf1fb"><td colspan="8" style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#1a3a8f;padding:6px 14px;"><i class="fa-regular fa-calendar-days"></i> ${ds}</td></tr>`;
            }

            return `${separator}<tr style="background:${bg}">
                <td><strong style="color:#1a2540">${e.invoice}</strong><br><small style="color:#aaa;font-size:10px">${e.id}</small></td>
                <td>${e.entry_date}</td>
                <td><strong>${e.name}</strong></td>
                <td>${e.company || '—'}</td>
                <td>${e.transporter_name}<br><small style="color:#888">${e.plate_no}</small><br><small style="color:#888">${e.location}</small></td>
                <td style="text-align:center">${qty} ${unitShort}<br><small style="color:#888">${priceStr}</small></td>
                <td style="text-align:right"><strong>$${usdVal.toFixed(2)}</strong><br><small style="color:#f59e0b">${iqdVal} IQD</small></td>
            </tr>`;
        }).join('');
    }

    const win = window.open('', '_blank');
    win.document.write(AutoI18n.translateDoc(`<!DOCTYPE html><html lang="en"><head>
    <meta charset="UTF-8"><title>${modeName} — ${periodLabel}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css">
    <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Inter',sans-serif;background:#fff;color:#1a2540;font-size:12.5px;line-height:1.5;position:relative;overflow-x:hidden}

    /* ── Geometric corners (same as invoice) ── */
    .g{position:fixed;width:0;height:0;border-style:solid;z-index:0}
    .g1{top:0;left:0;border-width:160px 140px 0 0;border-color:#1a3a8f transparent transparent transparent}
    .g2{top:0;left:0;border-width:110px 90px 0 0;border-color:#c8d6f0 transparent transparent transparent}
    .g3{top:0;right:0;border-width:0 190px 140px 0;border-color:transparent #e0e8f8 transparent transparent}
    .g4{top:0;right:0;border-width:0 130px 100px 0;border-color:transparent #c8d6f0 transparent transparent}
    .g5{bottom:0;left:0;border-width:0 0 130px 160px;border-color:transparent transparent #1a3a8f transparent}
    .g6{bottom:0;left:0;border-width:0 0 80px 100px;border-color:transparent transparent #c8d6f0 transparent}
    .g7{bottom:0;right:0;border-width:0 120px 160px 0;border-color:transparent #1a3a8f transparent transparent}
    .g8{bottom:0;right:0;border-width:0 80px 100px 0;border-color:transparent #c8d6f0 transparent transparent}

    .page{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:52px 48px}

    /* ── Header ── */
    .rpt-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px}
    .rpt-title-wrap .rpt-type{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.15em;color:#1a3a8f;margin-bottom:6px}
    .rpt-title{font-size:44px;font-weight:900;color:#1a2540;letter-spacing:-2px;text-transform:uppercase;line-height:1}
    .rpt-period{font-size:13px;font-weight:600;color:#4a5d75;margin-top:6px}
    .co-block{text-align:right}
    .co-logo{width:64px;height:64px;border-radius:14px;margin:0 0 8px auto;overflow:hidden}
    .co-logo img{width:100%;height:100%;object-fit:contain}
    .co-name{font-size:15px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
    .co-sub{font-size:10px;color:#7a91b0;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}

    /* ── KPI bar ── */
    .kpi-bar{display:flex;gap:0;border:1.5px solid #e5e9f5;border-radius:14px;overflow:hidden;margin-bottom:32px}
    .kpi{flex:1;padding:16px 20px;text-align:center;border-right:1px solid #e5e9f5}
    .kpi:last-child{border-right:none}
    .kpi-label{font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:#7a91b0;margin-bottom:5px}
    .kpi-value{font-size:18px;font-weight:900;color:#1a2540;letter-spacing:-.02em}
    .kpi-value.blue{color:#1a3a8f}.kpi-value.green{color:#10b981}.kpi-value.orange{color:#f59e0b}
    .kpi-sub{font-size:10px;color:#7a91b0;margin-top:2px}

    /* ── Table ── */
    table{width:100%;border-collapse:collapse;margin-bottom:10px}
    thead tr{background:#1a3a8f;color:#fff}
    thead th{padding:10px 12px;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;white-space:nowrap}
    tbody td{padding:9px 12px;border-bottom:1px solid #edf1f8;font-size:11.5px;color:#2d3a5e;vertical-align:top}
    tbody td strong{color:#1a2540}
    tbody td small{font-size:10px;color:#999;display:block;margin-top:1px}

    /* ── Totals ── */
    .tot-wrap{display:flex;justify-content:flex-end;margin:16px 0 28px}
    .tot-box{min-width:280px}
    .tot-row{display:flex;justify-content:space-between;padding:6px 14px;font-size:12.5px;color:#4a5d75}
    .tot-row.sub{background:#f0f4ff;border-radius:4px;font-weight:600;color:#1a2540}
    .tot-row.grand{background:#1a3a8f;color:#fff;padding:10px 14px;border-radius:8px;font-weight:700;font-size:14px;margin-top:4px}

    /* ── Footer ── */
    .rpt-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:20px;margin-top:4px}
    .label-sm{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:6px}
    .footer-note{font-size:11px;color:#7a91b0;max-width:300px;text-align:right;line-height:1.6}

    @media print{@page{margin:0;size:A4}body,thead tr,.g,.kpi-bar{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body>
    <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
    <div class="g g5"></div><div class="g g6"></div><div class="g g7"></div><div class="g g8"></div>
    <div class="page">

        <div class="rpt-top">
            <div class="rpt-title-wrap">
                <div class="rpt-type">${modLabel} · ${periodLabel}</div>
                <div class="rpt-title">${modeName.split(' ')[0]}<br>${modeName.split(' ').slice(1).join(' ')}</div>
                <div class="rpt-period">Generated: ${printDate} &nbsp;|&nbsp; Rate: 1 USD = ${rate.toLocaleString()} IQD</div>
            </div>
            <div class="co-block">
                <div class="co-logo"><img src="${logoUrl}" alt="NUN"></div>
                <div class="co-name">NUN Company</div>
                <div class="co-sub">Ready Mix Concrete</div>
            </div>
        </div>

        <div class="kpi-bar">
            <div class="kpi"><div class="kpi-label">Total Entries</div><div class="kpi-value blue">${filtered.length}</div><div class="kpi-sub">records</div></div>
            <div class="kpi"><div class="kpi-label">Total Quantity</div><div class="kpi-value green">${totalQty.toFixed(2)}</div><div class="kpi-sub">${unitPrint}</div></div>
            <div class="kpi"><div class="kpi-label">Revenue (USD)</div><div class="kpi-value blue">$${totalUSD.toFixed(2)}</div><div class="kpi-sub">USD</div></div>
            <div class="kpi"><div class="kpi-label">Revenue (IQD)</div><div class="kpi-value orange">${totalIQD}</div><div class="kpi-sub">IQD</div></div>
        </div>

        <table>
            <thead>${thHtml}</thead>
            <tbody>
                ${rowsHtml || `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#999">No entries found.</td></tr>`}
                <tr style="background:#edf1fb">
                    <td colspan="5" style="text-align:right;font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#1a3a8f">Totals</td>
                    <td style="text-align:center;font-weight:800;color:#1a2540">${totalQty.toFixed(2)} ${unitShort}</td>
                    <td style="text-align:right;font-weight:800;color:#1a2540">$${totalUSD.toFixed(2)}</td>
                </tr>
            </tbody>
        </table>

        <div class="tot-wrap"><div class="tot-box">
            <div class="tot-row sub"><span>Subtotal</span><span>$${totalUSD.toFixed(2)} USD</span></div>
            <div class="tot-row"><span>Equivalent (IQD)</span><span>${totalIQD} IQD</span></div>
            <div class="tot-row grand"><span>TOTAL</span><span>$${totalUSD.toFixed(2)}</span></div>
        </div></div>

        <div class="rpt-footer">
            <div>
                <div class="label-sm">Generated by</div>
                <div style="font-size:11px;color:#4a5d75">LogisticsPro Management System<br><strong style="color:#1a3a8f">${printDate}</strong></div>
            </div>
            <div>
                <div class="label-sm" style="text-align:right">Summary</div>
                <div class="footer-note"><strong style="color:#1a2540">${filtered.length} records</strong> · <strong>${totalQty.toFixed(2)} ${unitPrint}</strong> · Period: <strong>${periodLabel}</strong></div>
            </div>
        </div>

    </div>
    <script>setTimeout(() => window.print(), 700);<\/script>
    </body></html>`, lang));
    win.document.close();
};

function renderGasolineReport() {
    const state = moduleState['gasoline'];
    const entries = state.entries;
    const tbodyEl = document.querySelector('#gasoline-entries-table tbody');
    const searchEl = document.getElementById('gasoline-search');
    const searchQuery = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const dateFromEl = document.getElementById('gasoline-date-from');
    const dateToEl = document.getElementById('gasoline-date-to');
    const dateFrom = dateFromEl ? dateFromEl.value : '';
    const dateTo = dateToEl ? dateToEl.value : '';

    if (!tbodyEl) return;
    tbodyEl.innerHTML = '';

    const headEl = document.getElementById('gasoline-table-head');
    if (headEl) {
        headEl.innerHTML = `<tr>
            <th>Date</th>
            <th>Plate / Name</th>
            <th>Liters</th>
            <th>Invoice</th>
            <th>Note</th>
            <th style="text-align:right">Actions</th>
        </tr>`;
    }

    const filtered = entries.filter(e => {
        const ds = (e.entry_date || '').slice(0, 10);
        if (dateFrom && ds < dateFrom) return false;
        if (dateTo && ds > dateTo) return false;
        if (searchQuery) {
            const s = `${e.name} ${e.invoice} ${e.plate_no} ${e.note} ${e.id}`.toLowerCase();
            if (!s.includes(searchQuery)) return false;
        }
        return true;
    });

    const totalLiters = filtered.reduce((s, e) => s + parseFloat(e.litter || 0), 0);
    const totEl = document.getElementById('gasoline-report-total');
    const cntEl = document.getElementById('gasoline-report-count');
    if (totEl) totEl.textContent = totalLiters.toFixed(2) + ' L';
    if (cntEl) cntEl.textContent = filtered.length + ' ' + (t('entries') || 'entries');

    function renderSlice(slice) {
        tbodyEl.innerHTML = '';
        if (!slice.length) {
            tbodyEl.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem">${t('no_entries') || 'No entries'}</td></tr>`;
            return;
        }
        slice.forEach(entry => {
            const editBtn = currentUserRole !== 'viewer' ? `<button class="action-btn" title="Edit" onclick="editEntry('${entry.id}','gasoline')"><i class="fa-solid fa-pencil"></i></button>` : '';
            const deleteBtn = currentUserRole !== 'viewer' ? `<button class="action-btn del" title="Delete" onclick="deleteEntry('${entry.id}','gasoline')"><i class="fa-solid fa-trash"></i></button>` : '';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${entry.entry_date}</td>
                <td><strong>${entry.name}</strong><br><small>${entry.plate_no || ''}</small></td>
                <td>${entry.litter} L</td>
                <td><strong>${entry.invoice || '—'}</strong></td>
                <td>${entry.note || '—'}</td>
                <td style="text-align:right">${editBtn}${deleteBtn}${currentUserRole === 'viewer' ? '—' : ''}</td>
            `;
            tbodyEl.appendChild(tr);
        });
    }

    if (!filtered.length) {
        renderSlice([]);
    } else {
        Pagination.init('gasoline-entries-table', filtered, renderSlice);
    }
}

function printGasolineReport(lang) {
    const state = moduleState['gasoline'];
    const entries = state.entries;

    let totalLiters = 0;
    const searchEl = document.getElementById('gasoline-search');
    const searchQuery = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const dateFromEl = document.getElementById('gasoline-date-from');
    const dateToEl = document.getElementById('gasoline-date-to');
    const dateFrom = dateFromEl ? dateFromEl.value : '';
    const dateTo = dateToEl ? dateToEl.value : '';
    const logoUrl = '../assets/img/logo.jpg';

    const filtered = entries.filter(e => {
        const ds = (e.entry_date || '').slice(0, 10);
        if (dateFrom && ds < dateFrom) return false;
        if (dateTo && ds > dateTo) return false;
        if (searchQuery) {
            const s = `${e.name} ${e.invoice} ${e.plate_no} ${e.note} ${e.id}`.toLowerCase();
            if (!s.includes(searchQuery)) return false;
        }
        return true;
    });

    const modeName = tIn('report_label', lang);

    let periodLabel = tIn('overall_report', lang);
    if (dateFrom && dateTo) periodLabel = `${dateFrom} — ${dateTo}`;
    else if (dateFrom) periodLabel = `${dateFrom} ${tIn('report_onwards', lang)}`;
    else if (dateTo) periodLabel = `${tIn('report_up_to', lang)} ${dateTo}`;
    let rowsHtml = '';
    let thHtml = `<tr><th>Date</th><th>Plate / Name</th><th>Liters</th><th>Invoice</th><th>Note</th></tr>`;
    rowsHtml = filtered.map((e, i) => {
        totalLiters += parseFloat(e.litter) || 0;
        const bg = i % 2 === 0 ? '#ffffff' : '#f7f9ff';
        return `<tr style="background:${bg}">
            <td>${e.entry_date}</td>
            <td><strong>${e.name}</strong><br><small style="color:#888">${e.plate_no || ''}</small></td>
            <td><strong>${e.litter} L</strong></td>
            <td>${e.invoice || '—'}</td>
            <td>${e.note || '—'}</td>
        </tr>`;
    }).join('');

    const printDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
    const win = window.open('', '_blank');
    win.document.write(AutoI18n.translateDoc(`<!DOCTYPE html><html lang="en"><head>
    <meta charset="UTF-8"><title>Gasoline — ${modeName}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css">
    <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Inter',sans-serif;background:#fff;color:#1a2540;font-size:12.5px;line-height:1.5;position:relative;overflow-x:hidden}
    /* ── Geometric corners (same as invoice) ── */
    .g{position:fixed;width:0;height:0;border-style:solid;z-index:0}
    .g1{top:0;left:0;border-width:160px 140px 0 0;border-color:#1a3a8f transparent transparent transparent}
    .g2{top:0;left:0;border-width:110px 90px 0 0;border-color:#c8d6f0 transparent transparent transparent}
    .g3{top:0;right:0;border-width:0 190px 140px 0;border-color:transparent #e0e8f8 transparent transparent}
    .g4{top:0;right:0;border-width:0 130px 100px 0;border-color:transparent #c8d6f0 transparent transparent}
    .g5{bottom:0;left:0;border-width:0 0 130px 160px;border-color:transparent transparent #1a3a8f transparent}
    .g6{bottom:0;left:0;border-width:0 0 80px 100px;border-color:transparent transparent #c8d6f0 transparent}
    .g7{bottom:0;right:0;border-width:0 120px 160px 0;border-color:transparent #1a3a8f transparent transparent}
    .g8{bottom:0;right:0;border-width:0 80px 100px 0;border-color:transparent #c8d6f0 transparent transparent}

    .page{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:52px 48px}
    .rpt-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px}
    .rpt-title-wrap .rpt-type{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.15em;color:#1a3a8f;margin-bottom:6px}
    .rpt-title{font-size:44px;font-weight:900;color:#1a2540;letter-spacing:-2px;text-transform:uppercase;line-height:1}
    .rpt-period{font-size:13px;font-weight:600;color:#4a5d75;margin-top:6px}
    .co-block{text-align:right}
    .co-logo{width:64px;height:64px;border-radius:14px;margin:0 0 8px auto;overflow:hidden}
    .co-logo img{width:100%;height:100%;object-fit:contain}
    .co-name{font-size:15px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
    .co-sub{font-size:10px;color:#7a91b0;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}

    .kpi-bar{display:flex;gap:0;border:1.5px solid #e5e9f5;border-radius:14px;overflow:hidden;margin-bottom:32px}
    .kpi{flex:1;padding:16px 20px;text-align:center;border-right:1px solid #e5e9f5}
    .kpi:last-child{border-right:none}
    .kpi-label{font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:#7a91b0;margin-bottom:5px}
    .kpi-value{font-size:18px;font-weight:900;color:#1a2540;letter-spacing:-.02em}
    .kpi-value.blue{color:#1a3a8f}.kpi-value.green{color:#10b981}.kpi-value.orange{color:#f59e0b}
    .kpi-sub{font-size:10px;color:#7a91b0;margin-top:2px}

    table{width:100%;border-collapse:collapse;margin-bottom:10px}
    thead tr{background:#1a3a8f;color:#fff}
    thead th{padding:10px 12px;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;white-space:nowrap;text-align:left}
    tbody td{padding:9px 12px;border-bottom:1px solid #edf1f8;font-size:11.5px;color:#2d3a5e;vertical-align:top}
    tbody td strong{color:#1a2540}
    tbody td small{font-size:10px;color:#999;display:block;margin-top:1px}

    .inv-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:24px;margin-top:24px;}
    .notes-text{font-size:11px;color:#7a91b0;max-width:280px;text-align:right;line-height:1.6}
    @media print{@page{margin:0;size:A4}body,thead tr,.g{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body>
    <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
    <div class="g g5"></div><div class="g g6"></div><div class="g g7"></div><div class="g g8"></div>
    <div class="page">
        <div class="rpt-top">
            <div class="rpt-title-wrap">
                <div class="rpt-type">Operational Detail</div>
                <div class="rpt-title">${modeName}</div>
                <div class="rpt-period">Period: ${periodLabel}</div>
            </div>
            <div class="co-block">
                <div class="co-logo"><img src="${logoUrl}" alt="NUN"></div>
                <div class="co-name">NUN Company</div>
                <div class="co-sub">Logistics Division</div>
            </div>
        </div>
        <div class="kpi-bar">
            <div class="kpi"><div class="kpi-label">Entries</div><div class="kpi-value blue">${filtered.length}</div><div class="kpi-sub">Records</div></div>
            <div class="kpi"><div class="kpi-label">Total Volume</div><div class="kpi-value green">${totalLiters.toFixed(2)}</div><div class="kpi-sub">Liters</div></div>
            <div class="kpi"><div class="kpi-label">Date Generated</div><div class="kpi-value orange" style="font-size:14px">${printDate}</div><div class="kpi-sub">System Clock</div></div>
        </div>
        <table>
            <thead>${thHtml}</thead>
            <tbody>${rowsHtml || '<tr><td colspan="5" style="text-align:center;padding:2rem">No entries found.</td></tr>'}</tbody>
        </table>
        <div class="inv-footer">
            <div>
                <div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:8px">Generated by</div>
                <div style="font-size:12px;color:#4a5d75">LogisticsPro System</div>
            </div>
            <div>
                <div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:8px;text-align:right">End of Report</div>
                <div class="notes-text">Gasoline history report containing exactly ${filtered.length} matching rows.</div>
            </div>
        </div>
    </div>
    <script>setTimeout(() => window.print(), 700);<\/script>
    </body></html>`, lang));
    win.document.close();
}

window.bulkDeleteGasolineName = function (name) {
    showConfirmDialog(
        `Are you sure you want to delete ALL gasoline entries for "${name}"? This cannot be undone.`,
        async () => {
            try {
                const entriesToDelete = moduleState['gasoline'].entries.filter(e => e.name === name);
                if (!entriesToDelete.length) return;

                // Disable interaction during bulk delete
                document.body.style.pointerEvents = 'none';

                let successCount = 0;
                for (const entry of entriesToDelete) {
                    const resp = await fetch('api.php?action=delete_entry&table=gasoline', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: entry.id })
                    });
                    const data = await resp.json();
                    if (data.success) successCount++;
                }

                showToast(`Successfully deleted ${successCount} entries for ${name}.`);
                fetchModuleData('gasoline');
            } catch (e) {
                showWarnDialog(t('error_bulk_delete') || 'Error during bulk deletion.', 'danger');
                console.error(e);
            } finally {
                document.body.style.pointerEvents = 'auto';
            }
        }
    );
};
