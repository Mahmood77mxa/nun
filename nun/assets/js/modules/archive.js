// ============================================================
//  archive.js — Yearly report + Archive modal + Print/Export
// ============================================================

// ---- Yearly Report ----
async function renderYearlyReport(mod) {
    const isT   = mod === 'transport';
    const isGas = mod === 'gasoline';
    
    // Set standard selectors based on module type
    let tblBodyId, tblHeadId, totElId, qtyElId, titElId;
    if (isGas) {
        tblBodyId = 'gasoline-entries-table'; 
        tblHeadId = 'gasoline-table-head';
        totElId   = 'gasoline-report-count'; // Actually gasoline-report-total is liters, count is entries
        qtyElId   = 'gasoline-report-total';
        titElId   = 'gasoline-report-title';
    } else {
        tblBodyId = isT ? 'entries-table' : 'stone-entries-table';
        tblHeadId = isT ? 'table-head' : 'stone-table-head';
        totElId   = isT ? 'report-total' : 'stone-report-total';
        qtyElId   = isT ? 'report-qty' : 'stone-report-qty';
        titElId   = isT ? 'report-title' : 'stone-report-title';
    }

    const rc   = document.getElementById(`${mod}-report-container`);
    const body = document.querySelector(`#${tblBodyId} tbody`);
    const head = document.getElementById(tblHeadId);
    const totEl = document.getElementById(totElId);
    const qtyEl = document.getElementById(qtyElId);
    const titEl = document.getElementById(titElId);

    if (!body) return;
    if (rc) rc.classList.remove('hidden');

    const year = new Date().getFullYear();
    if (titEl) titEl.textContent = `${t('yearly_report') || 'Yearly Report'} — ${year}`;
    body.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem"><i class="fa-solid fa-hourglass-half"></i> Loading…</td></tr>`;

    try {
        const resp = await fetch(`api.php?action=report_yearly&table=${mod}&year=${year}`);
        const data = await resp.json();
        if (data.error) { body.innerHTML = `<tr><td colspan="5" style="color:red;padding:1rem">${data.error}</td></tr>`; return; }

        if (isGas) {
            if (totEl) totEl.textContent = `${data.count} ${t('entries', 'entries')}`; // Use totEl for records in gasoline
            if (qtyEl) qtyEl.textContent = `${data.total_quantity.toFixed(2)} L`;
            
            if (head) head.innerHTML = `<tr>
                <th>${t('month') || 'Month'}</th>
                <th>${t('entries') || 'Entries'}</th>
                <th>Total Liters</th>
                <th style="width:110px;text-align:center">Archive</th>
            </tr>`;
        } else {
            if (totEl) totEl.textContent = `$${data.total_revenue.toFixed(2)}`;
            if (qtyEl) qtyEl.textContent = `${data.total_quantity.toFixed(2)} ${t('tons')}`;
            
            if (head) head.innerHTML = `<tr>
                <th>${t('month') || 'Month'}</th>
                <th>${t('entries') || 'Entries'}</th>
                <th>${t('total_quantity') || 'Total Quantity'}</th>
                <th>${t('total_revenue')  || 'Total Revenue'}</th>
                <th style="width:110px;text-align:center">Archive</th>
            </tr>`;
        }

        body.innerHTML = '';
        if (!data.monthly_breakdown?.length) {
            body.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem">${t('no_entries')}</td></tr>`;
            return;
        }

        data.monthly_breakdown.forEach(row => {
            const mn = getMonthNames()[(row.month || 1) - 1];
            const tr = document.createElement('tr');
            
            if (isGas) {
                tr.innerHTML = `
                    <td><strong>${mn}</strong></td>
                    <td>${row.count}</td>
                    <td><strong>${parseFloat(row.total_quantity).toFixed(2)} L</strong></td>
                    <td style="text-align:center">
                        <button class="btn btn-secondary btn-sm" onclick="showMonthArchive('${mod}',${year},${row.month},'${mn}')">
                            <i class="fa-regular fa-folder-open"></i> View
                        </button>
                    </td>`;
            } else {
                tr.innerHTML = `
                    <td><strong>${mn}</strong></td>
                    <td>${row.count}</td>
                    <td>${parseFloat(row.total_quantity).toFixed(2)} ${t('tons')}</td>
                    <td><strong>$${parseFloat(row.total_revenue).toFixed(2)}</strong></td>
                    <td style="text-align:center">
                        <button class="btn btn-secondary btn-sm" onclick="showMonthArchive('${mod}',${year},${row.month},'${mn}')">
                            <i class="fa-regular fa-folder-open"></i> View
                        </button>
                    </td>`;
            }
            body.appendChild(tr);
        });
    } catch (e) {
        body.innerHTML = `<tr><td colspan="5" style="color:red;padding:1rem">${t('server_unreachable') || 'Server unreachable'}</td></tr>`;
        console.error(e);
    }
}

// ---- Archive Modal ----
window.showMonthArchive = async function (mod, year, month, monthName) {
    let modal = document.getElementById('archive-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'archive-modal';
        modal.innerHTML = `
            <div class="archive-modal-backdrop" onclick="closeArchiveModal()"></div>
            <div class="archive-modal-box glass-card">
                <div class="archive-modal-header">
                    <h2 id="archive-modal-title">Archive</h2>
                    <div style="display:flex;gap:0.5rem;align-items:center;">
                        <button class="btn btn-secondary btn-sm" onclick="printArchive()"><i class="fa-solid fa-print"></i> Print</button>
                        <button class="btn btn-primary btn-sm"   onclick="exportArchiveCsv()">📥 Export Excel</button>
                        <button class="action-btn" onclick="closeArchiveModal()" style="font-size:1.1rem;margin-left:0.25rem;">✕</button>
                    </div>
                </div>
                <div class="archive-modal-stats" id="archive-modal-stats"></div>
                <div class="table-responsive" id="archive-modal-scroll">
                    <table id="archive-modal-table">
                        <thead id="archive-modal-head"><tr></tr></thead>
                        <tbody id="archive-modal-body"></tbody>
                    </table>
                </div>
            </div>`;
        document.body.appendChild(modal);
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    document.getElementById('archive-modal-title').innerHTML = `<i class="fa-regular fa-folder-open"></i> ${monthName} ${year} — Archive`;
    document.getElementById('archive-modal-body').innerHTML    = `<tr><td colspan="7" style="text-align:center;padding:2rem"><i class="fa-solid fa-hourglass-half"></i> Loading…</td></tr>`;
    document.getElementById('archive-modal-stats').innerHTML   = '';

    try {
        const resp = await fetch(`api.php?action=get_data&table=${mod}`);
        const data = await resp.json();
        if (!data.success) throw new Error(data.error);

        const pad     = String(month).padStart(2, '0');
        const entries = data.entries.filter(e => (e.entry_date || '').slice(0, 7) === `${year}-${pad}`);
        window._archiveExportData = entries;

        const rate = getExchangeRate();
        let totalUSD = 0, totalQty = 0;
        entries.forEach(e => {
            if (mod !== 'gasoline') {
                const r = parseFloat(e.exchange_rate || rate) || rate;
                const amt = parseFloat(e.total || 0);
                const qty = parseFloat(e.quantity || 0);
                totalUSD += toUSD(amt, e.currency || 'USD', r);
                totalQty += qty;
            } else {
                totalQty += parseFloat(e.litter || 0);
            }
        });

        if (mod === 'gasoline') {
            document.getElementById('archive-modal-stats').innerHTML = `
                <span class="archive-stat"><i class="fa-solid fa-box-open"></i> ${entries.length} Entries</span>
                <span class="archive-stat"><i class="fa-solid fa-scale-balanced"></i> ${totalQty.toFixed(2)} Liters</span>`;
                
            document.getElementById('archive-modal-head').innerHTML = `<tr>
                <th>Date</th><th>Plate/Name</th><th>Liters</th><th>Invoice</th><th>Note</th>
            </tr>`;
        } else {
            document.getElementById('archive-modal-stats').innerHTML = `
                <span class="archive-stat"><i class="fa-solid fa-box-open"></i> ${entries.length} Entries</span>
                <span class="archive-stat"><i class="fa-solid fa-scale-balanced"></i> ${totalQty.toFixed(2)} tons</span>
                <span class="archive-stat"><i class="fa-solid fa-money-bill-wave"></i> $${totalUSD.toFixed(2)} USD</span>
                <span class="archive-stat">≈ ${formatIQD(totalUSD * rate)}</span>`;

            document.getElementById('archive-modal-head').innerHTML = `<tr>
                <th>Invoice</th><th>Date</th><th>Name</th><th>Company</th>
                <th>Transporter</th><th>Qty & Price</th><th>Total</th>
            </tr>`;
        }

        const tbody = document.getElementById('archive-modal-body');
        if (!entries.length) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem">No entries for this month.</td></tr>`;
        } else {
            tbody.innerHTML = '';
            entries.forEach(entry => {
                const tr = document.createElement('tr');
                if (mod === 'gasoline') {
                    tr.innerHTML = `
                        <td>${entry.entry_date}</td>
                        <td><strong>${entry.name}</strong><br><small>${entry.plate_no || ''}</small></td>
                        <td><strong>${entry.litter} L</strong></td>
                        <td>${entry.invoice || '—'}</td>
                        <td>${entry.note || '—'}</td>`;
                } else {
                    const cur  = entry.currency || 'USD';
                    const r    = parseFloat(entry.exchange_rate) || rate;
                    const tot  = parseFloat(entry.total);
                    const qty  = parseFloat(entry.quantity);
                    const p    = parseFloat(entry.price);
                    const disp = cur === 'USD'
                        ? `<strong>$${tot.toFixed(2)} USD</strong><br><small class="iqd-badge">${formatIQD(tot * r)}</small>`
                        : `<strong>${formatIQD(tot)}</strong><br><small class="iqd-badge">$${(tot / r).toFixed(2)} USD</small>`;
                    tr.innerHTML = `
                        <td><strong>${entry.invoice}</strong><br><small class="muted-id">${entry.id}</small></td>
                        <td>${entry.entry_date}</td>
                        <td>${entry.name}</td>
                        <td>${entry.company || '—'}</td>
                        <td>${entry.transporter_name}<br><small>${entry.plate_no}</small><br><small>${entry.location}</small></td>
                        <td>${qty} tons<br><small>@ ${cur === 'USD' ? '$' + p.toFixed(2) : formatIQD(p)}</small></td>
                        <td>${disp}</td>`;
                }
                tbody.appendChild(tr);
            });
        }
    } catch (e) {
        document.getElementById('archive-modal-body').innerHTML = `<tr><td colspan="7" style="color:red;padding:1rem">Error loading data.</td></tr>`;
        console.error(e);
    }
};

window.closeArchiveModal = function () {
    const m = document.getElementById('archive-modal');
    if (m) m.classList.remove('active');
    document.body.style.overflow = '';
};

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeArchiveModal(); });

// ---- Archive: Print ----
window.printArchive = function (lang) {
    if (!lang) { showLangPickerDialog(l => printArchive(l)); return; }
    const titleEl = document.getElementById('archive-modal-title');
    const title   = titleEl?.textContent || 'Archive';
    const entries = window._archiveExportData || [];
    const rate    = getExchangeRate();

    let totalUSD = 0, totalQty = 0;
    entries.forEach(e => {
        const r = parseFloat(e.exchange_rate || rate) || rate;
        totalUSD += toUSD(parseFloat(e.total || 0), e.currency || 'USD', r);
        totalQty += parseFloat(e.quantity || 0);
    });
    const totalIQD  = Math.round(totalUSD * rate).toLocaleString();
    const printDate = new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' });

    const rowsHtml = entries.map((entry, i) => {
        const cur       = entry.currency || 'USD';
        const r         = parseFloat(entry.exchange_rate) || rate;
        const total     = parseFloat(entry.total);
        const qty       = parseFloat(entry.quantity);
        const price     = parseFloat(entry.price);
        const totalUSDv = cur === 'IQD' ? total / r : total;
        const totalIQDv = cur === 'USD' ? total * r : total;
        const priceStr  = cur === 'USD' ? `$${price.toFixed(2)} USD` : `${Math.round(price).toLocaleString()} IQD`;
        const bg        = i % 2 === 0 ? '#ffffff' : '#f8faff';
        return `<tr style="background:${bg}">
            <td style="color:#aaa;font-size:10px">${i + 1}</td>
            <td><strong>${entry.invoice}</strong></td>
            <td>${entry.entry_date}</td>
            <td>${entry.name}</td>
            <td>${entry.company || '—'}</td>
            <td>${entry.transporter_name}<br><small>${entry.plate_no}</small></td>
            <td>${entry.location || '—'}</td>
            <td>${qty} tons<br><small>@ ${priceStr}</small></td>
            <td><strong>$${totalUSDv.toFixed(2)}</strong><br><small>${Math.round(totalIQDv).toLocaleString()} IQD</small></td>
        </tr>`;
    }).join('');

    const win = window.open('', '_blank');
    win.document.write(AutoI18n.translateDoc(`<!DOCTYPE html><html lang="en"><head>
    <meta charset="UTF-8"><title>${title}</title>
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
    .co-logo{width:80px;height:auto;margin:0 0 8px auto;display:block}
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
    .totals-row td{background:#f0f4ff!important;border-top:2px solid #2a4a8f;border-bottom:none;font-weight:700;color:#1a2540}

    .inv-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:24px;margin-top:24px;}
    .notes-text{font-size:11px;color:#7a91b0;max-width:280px;text-align:right;line-height:1.6}
    @media print{@page{margin:0;size:A4}body,thead tr,.g{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body>
    <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
    <div class="g g5"></div><div class="g g6"></div><div class="g g7"></div><div class="g g8"></div>
    <div class="page">
        <div class="rpt-top">
            <div class="rpt-title-wrap">
                <div class="rpt-type">Historical Archive</div>
                <div class="rpt-title">Monthly Archive</div>
                <div class="rpt-period">Dataset: ${title}</div>
            </div>
            <div class="co-block">
                <img src="../assets/img/logo.jpg" class="co-logo" alt="Logo">
                <div class="co-name">NUN Company</div>
                <div class="co-sub">Ready Mix Concrete</div>
            </div>
        </div>
        <div class="kpi-bar">
            <div class="kpi"><div class="kpi-label">Entries</div><div class="kpi-value blue">${entries.length}</div><div class="kpi-sub">Records</div></div>
            <div class="kpi"><div class="kpi-label">Total Quantity</div><div class="kpi-value green">${totalQty.toFixed(2)}</div><div class="kpi-sub">tons</div></div>
            <div class="kpi"><div class="kpi-label">Revenue (USD)</div><div class="kpi-value blue">$${totalUSD.toFixed(2)}</div><div class="kpi-sub">USD</div></div>
            <div class="kpi"><div class="kpi-label">Revenue (IQD)</div><div class="kpi-value orange">${totalIQD}</div><div class="kpi-sub">IQD</div></div>
        </div>
        <table>
            <thead><tr><th>#</th><th>Invoice</th><th>Date</th><th>Name</th><th>Company</th><th>Transporter</th><th>Location</th><th>Qty & Price</th><th>Total</th></tr></thead>
            <tbody>
                ${rowsHtml || '<tr><td colspan="9" style="text-align:center;padding:2rem;color:#999">No entries.</td></tr>'}
                ${rowsHtml ? `<tr class="totals-row"><td colspan="7" style="text-align:right;padding-right:1rem">TOTALS</td><td>${totalQty.toFixed(2)} tons</td><td><strong>$${totalUSD.toFixed(2)}</strong><br><small>${totalIQD} IQD</small></td></tr>` : ''}
            </tbody>
        </table>
        <div class="inv-footer">
            <div>
                <div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:8px">Generated by</div>
                <div style="font-size:12px;color:#4a5d75">LogisticsPro Archive System<br><strong style="color:#1a3a8f">${printDate}</strong></div>
            </div>
            <div>
                <div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:8px;text-align:right">End of Document</div>
                <div class="notes-text">Official historical archive printout. Conversion rate applied: <strong>1 USD = ${rate.toLocaleString()} IQD</strong>.</div>
            </div>
        </div>
    </div>
    </body></html>`, lang));
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 600);
};

// ---- Archive: Export CSV ----
window.exportArchiveCsv = function () {
    const entries = window._archiveExportData || [];
    if (!entries.length) { showWarnDialog(t('no_data_to_export') || 'No data to export.', 'info', t('nothing_to_export') || 'Nothing to Export'); return; }
    const title    = document.getElementById('archive-modal-title')?.textContent || 'archive';
    const filename = title.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.csv';
    const cols     = ['id','entry_date','name','company','invoice','transporter_name','plate_no','location','price','currency','quantity','total','exchange_rate'];
    const csv      = [cols.join(','), ...entries.map(e => cols.map(c => `"${(e[c] ?? '').toString().replace(/"/g, '""')}"`).join(','))].join('\n');
    const a        = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })), download: filename });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
};
