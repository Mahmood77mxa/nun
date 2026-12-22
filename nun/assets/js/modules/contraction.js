// ============================================================
//  assets/js/modules/contraction.js  —  Contraction Debt
//  Excel model (exceldebt.xlsx):
//    Contract has no fixed %. Each Delivery carries its own split.
//    Upfront (%) = company pays immediately  |  Debt (%) = owed to us
//    Remaining Debt = Σ(delivery.total × debt%) − Σ payments
// ============================================================
const ContractionModule = (() => {
    'use strict';

    let contracts      = [];
    let activeContract = null;
    let deliveries     = [];
    let payments       = [];
    let totals         = {};
    let editingDeliveryId = null;   // set while the delivery form is editing an existing row

    // ---- API ----
    const api = (params, body = null) => {
        const url  = 'api.php?' + new URLSearchParams(params).toString();
        const opts = body
            ? { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) }
            : { method:'GET' };
        return fetch(url, opts).then(r => r.json());
    };

    const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2,7);

    // ---- Format ----
    const fmt = (n, cur='IQD') => {
        const v = parseFloat(n) || 0;
        if (cur === 'USD') return '$' + v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
        return v.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:0}) + ' IQD';
    };

    // Dual-currency display: primary value + secondary equivalent (like Gasoline Accounting)
    const dualFmt = (n, cur, rate) => {
        const v = parseFloat(n) || 0;
        const r = parseFloat(rate) || 1480;
        if (cur === 'USD') {
            const iqd = v * r;
            return `$${v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}<br><small style="color:var(--text-secondary);font-size:.72em;">≈ ${iqd.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:0})} IQD</small>`;
        } else {
            const usd = r > 0 ? v / r : 0;
            return `${v.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:0})} IQD<br><small style="color:var(--text-secondary);font-size:.72em;">≈ $${usd.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</small>`;
        }
    };

    const escHtml = s => String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

    // ============================================================
    //  CONTRACTS LIST
    // ============================================================
    const loadContracts = async () => {
        const res = await api({ action:'get_contracts' });
        if (res.error) { showToast(res.error,'error'); return; }
        contracts = res.contracts || [];
        renderContractsList();
    };

    const renderContractsList = () => {
        const el = document.getElementById('contraction-contracts-list');
        if (!el) return;
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        if (!contracts.length) {
            el.innerHTML = `<div style="padding:3rem;text-align:center;color:var(--text-secondary);">
                <i class="fa-solid fa-building-columns" style="font-size:2.5rem;margin-bottom:1rem;opacity:.4;"></i>
                <p>${canEdit ? t('cc_no_contracts') : 'No data here.'}</p></div>`;
            return;
        }
        el.innerHTML = contracts.map(c => {
            const s    = c.summary || {};
            const st   = c.status === 'completed' ? 'status-completed' : 'status-active';
            const sl   = c.status === 'completed' ? t('cc_status_completed') : t('cc_status_active');
            const cur  = c.currency || 'IQD';
            const rate = parseFloat(c.exchange_rate) || 1480;
            return `<div class="contraction-card glass-card" id="cc-${c.id}">
                <div class="cc-header">
                    <div class="cc-title-block">
                        <span class="cc-status ${st}">${sl}</span>
                        <h3 class="cc-company">${escHtml(c.company_name)}</h3>
                        ${c.project_name ? `<span class="cc-project"><i class="fa-solid fa-hard-hat"></i> ${escHtml(c.project_name)}</span>` : ''}
                    </div>
                    <div class="cc-actions">
                        <button class="btn btn-secondary btn-sm" onclick="ContractionModule.openContract('${c.id}')">
                            <i class="fa-solid fa-folder-open"></i> ${t('cc_open')}
                        </button>
                        ${canEdit ? `<button class="btn btn-danger btn-sm" onclick="ContractionModule.deleteContract('${c.id}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>` : ''}
                    </div>
                </div>
                <div class="cc-stats-row">
                    <div class="cc-stat">
                        <span class="cc-stat-label"><i class="fa-solid fa-truck-fast"></i> ${t('cc_stat_deliveries')}</span>
                        <span class="cc-stat-value">${s.delivery_count || 0}</span>
                    </div>
                    <div class="cc-stat">
                        <span class="cc-stat-label"><i class="fa-solid fa-money-bill-wave"></i> ${t('cc_stat_total_billed')}</span>
                        <span class="cc-stat-value">${dualFmt(s.total_amount, cur, rate)}</span>
                    </div>
                    <div class="cc-stat" style="color:#ef4444;">
                        <span class="cc-stat-label"><i class="fa-solid fa-clock" style="color:#ef4444;"></i> ${t('cc_stat_remaining_debt')}</span>
                        <span class="cc-stat-value" style="color:#ef4444;">${dualFmt(s.remaining_debt, cur, rate)}</span>
                    </div>
                </div>
                <div class="cc-footer">
                    <span><i class="fa-solid fa-calendar-check"></i> ${t('cc_started')}: ${c.start_date || '—'}</span>
                    ${c.note ? `<span><i class="fa-solid fa-note-sticky"></i> ${escHtml(c.note)}</span>` : ''}
                </div>
            </div>`;
        }).join('');
    };

    // ============================================================
    //  CONTRACT DETAIL
    // ============================================================
    const openContract = async (id) => {
        activeContract = contracts.find(c => c.id === id);
        if (!activeContract) return;
        document.getElementById('contraction-contracts-view').classList.add('hidden');
        document.getElementById('contraction-detail-view').classList.remove('hidden');
        document.getElementById('cc-detail-company').textContent = activeContract.company_name;
        document.getElementById('cc-detail-project').textContent = activeContract.project_name || '';
        document.getElementById('cc-detail-split').textContent   = activeContract.project_name
            ? activeContract.project_name : '';
        // reset delivery form defaults
        if (editingDeliveryId) cancelDeliveryEdit();
        document.getElementById('cd-date').value      = new Date().toISOString().slice(0,10);
        document.getElementById('cd-currency').value  = activeContract.currency || 'IQD';
        const sp = document.getElementById('cd-save-pct');
        if (sp && !sp.value) sp.value = '30';

        // Hide forms for viewers
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const formsContainer = document.getElementById('contraction-forms-container');
        if (formsContainer) formsContainer.style.display = canEdit ? '' : 'none';

        calcDeliveryPreview();
        await loadAll();
    };

    const loadAll = async () => {
        await Promise.all([loadDeliveries(), loadPayments()]);
    };

    // ---- DELIVERIES ----
    const loadDeliveries = async () => {
        if (!activeContract) return;
        const res = await api({ action:'get_deliveries', contract_id:activeContract.id });
        if (res.error) { showToast(res.error,'error'); return; }
        deliveries = res.deliveries || [];
        totals     = res.totals    || {};
        renderSummary();
        renderDeliveriesTable();
    };

    // ---- PAYMENTS ----
    const loadPayments = async () => {
        if (!activeContract) return;
        const res = await api({ action:'get_payments', contract_id:activeContract.id });
        if (res.error) { showToast(res.error,'error'); return; }
        payments = res.payments || [];
        renderPaymentsTable();
    };

    // ---- SUMMARY STATS ----
    const renderSummary = () => {
        const cur  = activeContract.currency || 'IQD';
        const rate = parseFloat(activeContract.exchange_rate) || 1480;
        document.getElementById('cc-total-billed').innerHTML   = dualFmt(totals.total_amount,   cur, rate);
        document.getElementById('cc-total-upfront').innerHTML  = dualFmt(totals.pay_portion,    cur, rate);
        document.getElementById('cc-total-debt').innerHTML     = dualFmt(totals.debt_portion,   cur, rate);
        document.getElementById('cc-total-paid').innerHTML     = dualFmt(totals.total_paid,     cur, rate);
        document.getElementById('cc-remaining-debt').innerHTML = dualFmt(totals.remaining_debt, cur, rate);
        document.getElementById('cc-total-m3').textContent     = (parseFloat(totals.total_m3)||0).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:2}) + ' m³';
    };

    // ---- DELIVERIES TABLE ----
    const renderDeliveriesTable = () => {
        const tbody = document.getElementById('cd-tbody');
        if (!tbody) return;

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const table = tbody.closest('table');
        const actionsTh = table?.querySelector('thead th:last-child');
        if (actionsTh) actionsTh.style.display = canEdit ? '' : 'none';

        if (!deliveries.length) {
            tbody.innerHTML = `<tr><td colspan="${canEdit ? 10 : 9}" style="text-align:center;color:var(--text-secondary);padding:2rem;">${canEdit ? t('cc_no_deliveries') : 'No data here.'}</td></tr>`;
            return;
        }
        const cur = activeContract.currency || 'IQD';
        tbody.innerHTML = deliveries.map((d,i) => {
            const wePay  = parseFloat(d.we_pay_pct ?? 30);
            const debt   = parseFloat(d.debt_pct   ?? 70);
            const dbtAmt = (parseFloat(d.total_amount) || 0) * debt / 100;
            return `<tr>
                <td>${i+1}</td>
                <td>${escHtml(d.entry_date||'')}</td>
                <td><strong>${escHtml(d.grade||'')}</strong></td>
                <td style="text-align:right;">${(parseFloat(d.quantity_m3)||0).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:3})}</td>
                <td style="text-align:right;">${fmt(d.unit_price, cur)}</td>
                <td style="text-align:right;font-weight:600;">${fmt(d.total_amount, cur)}</td>
                <td style="text-align:center;font-size:.8rem;">
                    <span style="color:#4f8ef7;">${wePay}%</span> /
                    <span style="color:#ef4444;">${debt}%</span>
                </td>
                <td style="text-align:right;color:#ef4444;font-weight:600;">${fmt(dbtAmt, cur)}</td>
                <td>${d.note ? escHtml(d.note) : '<span style="opacity:.4">—</span>'}</td>
                ${canEdit ? `<td style="text-align:right;white-space:nowrap;">
                    <button class="btn btn-secondary btn-xs" title="${t('edit_entry')}" aria-label="${t('edit_entry')}" onclick="ContractionModule.editDelivery('${d.id}')">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-danger btn-xs" onclick="ContractionModule.deleteDelivery('${d.id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>` : ''}
            </tr>`;
        }).join('');
    };

    // ---- PAYMENTS TABLE ----
    const renderPaymentsTable = () => {
        const tbody = document.getElementById('cp-tbody');
        if (!tbody) return;

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const table = tbody.closest('table');
        const actionsTh = table?.querySelector('thead th:last-child');
        if (actionsTh) actionsTh.style.display = canEdit ? '' : 'none';

        if (!payments.length) {
            tbody.innerHTML = `<tr><td colspan="${canEdit ? 6 : 5}" style="text-align:center;color:var(--text-secondary);padding:2rem;">${canEdit ? t('cc_no_payments') : 'No data here.'}</td></tr>`;
            return;
        }
        tbody.innerHTML = payments.map((p,i) => {
            const localStr = p.currency === 'USD'
                ? `$${parseFloat(p.amount_local).toLocaleString('en-US',{minimumFractionDigits:2})} × ${p.exchange_rate} = ${fmt(p.amount_iqd, 'IQD')}`
                : fmt(p.amount_iqd, 'IQD');
            return `<tr>
                <td>${i+1}</td>
                <td>${escHtml(p.entry_date||'')}</td>
                <td><span class="badge badge-success">${escHtml(p.pay_type||'cash')}</span></td>
                <td style="text-align:right;color:#22c55e;font-weight:600;">${localStr}</td>
                <td>${p.note ? escHtml(p.note) : '<span style="opacity:.4">—</span>'}</td>
                ${canEdit ? `<td style="text-align:right;">
                    <button class="btn btn-danger btn-xs" onclick="ContractionModule.deletePayment('${p.id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>` : ''}
            </tr>`;
        }).join('');
    };

    // ============================================================
    //  FORMS
    // ============================================================
    const calcDeliveryPreview = () => {
        const qty   = parseFloat(document.getElementById('cd-quantity')?.value) || 0;
        const price = parseFloat(document.getElementById('cd-price')?.value)    || 0;
        const sp    = parseFloat(document.getElementById('cd-save-pct')?.value) || 30;
        const dp    = 100 - sp;
        const total = qty * price;
        const cur   = document.getElementById('cd-currency')?.value || 'IQD';

        const dpEl = document.getElementById('cd-debt-pct');
        if (dpEl) dpEl.value = dp.toFixed(2);

        document.getElementById('cd-preview-total').textContent   = fmt(total, cur);
        const upEl  = document.getElementById('cd-preview-upfront');
        const dbtEl = document.getElementById('cd-preview-debt');
        if (upEl)  upEl.textContent  = fmt(total * sp / 100, cur);
        if (dbtEl) dbtEl.textContent = fmt(total * dp / 100, cur);
    };

    // keep old name as alias so inline oninput calls still work
    const calcDeliveryTotal = calcDeliveryPreview;

    const calcPaymentIqd = () => {
        const amt  = parseFloat(document.getElementById('cpay-amount').value)  || 0;
        const rate = parseFloat(document.getElementById('cpay-rate').value)    || 0;
        const cur  = document.getElementById('cpay-currency').value;
        const iqd  = cur === 'USD' && rate > 0 ? amt * rate : amt;
        document.getElementById('cpay-preview-iqd').textContent = cur === 'USD' && rate > 0
            ? `= ${fmt(iqd,'IQD')}` : '';
    };

    // ---- Save Contract (no % — percentage is per delivery) ----
    const saveContract = async () => {
        const company = document.getElementById('nc-company').value.trim();
        if (!company) { showToast(t('cc_company_required'),'warn'); return; }
        const data = {
            id:           uid(),
            created_at:   new Date().toISOString().slice(0,10),
            company_name: company,
            project_name: document.getElementById('nc-project').value.trim(),
            currency:     document.getElementById('nc-currency').value,
            exchange_rate:parseFloat(document.getElementById('nc-exchange-rate').value)||1480,
            start_date:   document.getElementById('nc-start-date').value,
            note:         document.getElementById('nc-note').value.trim()
        };
        const res = await api({ action:'save_contract' }, data);
        if (res.error) { showToast(res.error,'error'); return; }
        showToast(t('cc_contract_created'),'success');
        document.getElementById('new-contract-form').reset();
        document.getElementById('new-contract-panel').classList.add('hidden');
        await loadContracts();
    };

    // ---- Edit Delivery (re-uses the add form) ----
    const setDeliveryEditMode = (id) => {
        editingDeliveryId = id;
        const key = id ? 'update_entry' : 'add_delivery';
        const btn = document.getElementById('cd-submit-btn');
        btn.innerHTML = `<i class="fa-solid ${id ? 'fa-check' : 'fa-plus'}"></i> ${t(key)}`;
        document.getElementById('cd-cancel-btn').classList.toggle('hidden', !id);
    };

    const fillDeliveryForm = (d) => {
        const num = v => (v === '' ? '' : String(parseFloat(v) || 0));
        const set = (id, v) => { document.getElementById(id).value = v; };
        set('cd-date',     d.entry_date);
        set('cd-grade',    d.grade || '');
        set('cd-quantity', num(d.quantity_m3));
        set('cd-price',    num(d.unit_price));
        set('cd-save-pct', num(d.we_pay_pct ?? 30));
        set('cd-currency', d.currency || activeContract?.currency || 'IQD');
        set('cd-note',     d.note || '');
        // 'input' adds the thousand separators and refreshes the preview
        ['cd-quantity','cd-price','cd-save-pct'].forEach(id =>
            document.getElementById(id).dispatchEvent(new Event('input')));
        calcDeliveryPreview();
    };

    const editDelivery = (id) => {
        const d = deliveries.find(x => x.id === id);
        if (!d) return;
        setDeliveryEditMode(id);
        fillDeliveryForm(d);
        document.getElementById('cd-date').closest('.card').scrollIntoView({ behavior:'smooth', block:'start' });
        document.getElementById('cd-quantity').focus({ preventScroll:true });
    };

    const cancelDeliveryEdit = () => {
        setDeliveryEditMode(null);
        fillDeliveryForm({ entry_date:new Date().toISOString().slice(0,10), quantity_m3:'', unit_price:'' });
    };

    // ---- Save Delivery (% set per delivery) ----
    const saveDelivery = async () => {
        if (!activeContract) return;
        const qty   = parseFloat(document.getElementById('cd-quantity').value);
        const price = parseFloat(document.getElementById('cd-price').value);
        if (!qty || !price) { showToast(t('cc_qty_price_required'),'warn'); return; }
        const sp = parseFloat(document.getElementById('cd-save-pct').value) || 30;
        const data = {
            id:           editingDeliveryId || uid(),
            contract_id:  activeContract.id,
            entry_date:   document.getElementById('cd-date').value || new Date().toISOString().slice(0,10),
            grade:        document.getElementById('cd-grade').value.trim(),
            quantity_m3:  qty,
            unit_price:   price,
            we_pay_pct:   sp,
            debt_pct:     100 - sp,
            currency:     document.getElementById('cd-currency').value,
            note:         document.getElementById('cd-note').value.trim()
        };
        const res = await api({ action: editingDeliveryId ? 'update_delivery' : 'save_delivery' }, data);
        if (res.error) { showToast(res.error,'error'); return; }
        if (editingDeliveryId) {
            showToast(t('entry_updated'),'success');
            cancelDeliveryEdit();
            await loadDeliveries();
            return;
        }
        showToast(t('cc_delivery_saved'),'success');
        document.getElementById('cd-quantity').value = '';
        document.getElementById('cd-note').value     = '';
        calcDeliveryPreview();
        await loadDeliveries();
    };

    // ---- Save Payment ----
    const savePayment = async () => {
        if (!activeContract) return;
        const amt = parseFloat(document.getElementById('cpay-amount').value);
        if (!amt) { showToast(t('cc_payment_required'),'warn'); return; }
        const cur  = document.getElementById('cpay-currency').value;
        const rate = parseFloat(document.getElementById('cpay-rate').value) || 1;
        const data = {
            id:            uid(),
            contract_id:   activeContract.id,
            entry_date:    document.getElementById('cpay-date').value || new Date().toISOString().slice(0,10),
            amount_local:  amt,
            currency:      cur,
            exchange_rate: rate,
            pay_type:      document.getElementById('cpay-type').value,
            note:          document.getElementById('cpay-note').value.trim()
        };
        const res = await api({ action:'save_payment' }, data);
        if (res.error) { showToast(res.error,'error'); return; }
        showToast(t('cc_payment_recorded'),'success');
        document.getElementById('cpay-amount').value = '';
        document.getElementById('cpay-note').value   = '';
        document.getElementById('cpay-preview-iqd').textContent = '';
        await loadAll();
    };

    // ---- Delete ----
    const deleteDelivery = async (id) => {
        if (!confirm(t('cc_confirm_delete_delivery'))) return;
        const res = await api({ action:'delete_delivery' }, { id });
        if (res.error) { showToast(res.error,'error'); return; }
        showToast(t('cc_deleted'),'success');
        if (editingDeliveryId === id) cancelDeliveryEdit();
        await loadDeliveries();
    };

    const deletePayment = async (id) => {
        if (!confirm(t('cc_confirm_delete_payment'))) return;
        const res = await api({ action:'delete_payment' }, { id });
        if (res.error) { showToast(res.error,'error'); return; }
        showToast(t('cc_deleted'),'success');
        await loadAll();
    };

    const deleteContract = async (id) => {
        if (!confirm(t('cc_confirm_delete_contract'))) return;
        const res = await api({ action:'delete_contract' }, { id });
        if (res.error) { showToast(res.error,'error'); return; }
        showToast(t('cc_contract_deleted'),'success');
        await loadContracts();
    };

    // ---- Print ----
    // Payment type as written in the form's list; an unknown type stays as saved
    const payTypeName = (type, lang) =>
        escHtml(tIn({ bank: 'bank_transfer', material: 'material_exchange' }[type] || type || 'cash', lang));

    const printReport = (lang) => {
        if (!activeContract) return;
        if (!lang) { showLangPickerDialog(l => printReport(l)); return; }
        const tL = key => tIn(key, lang);
        const cur = activeContract.currency || 'IQD';
        const delRows = deliveries.map((d,i) => {
            const wePay  = parseFloat(d.we_pay_pct ?? 30);
            const dbtPct = parseFloat(d.debt_pct   ?? 70);
            const dbtAmt = (parseFloat(d.total_amount)||0) * dbtPct / 100;
            return `<tr>
                <td>${i+1}</td><td>${d.entry_date}</td><td>${escHtml(d.grade||'')}</td>
                <td style="text-align:right">${(parseFloat(d.quantity_m3)||0).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:3})}</td>
                <td style="text-align:right">${fmt(d.unit_price,cur)}</td>
                <td style="text-align:right;font-weight:600">${fmt(d.total_amount,cur)}</td>
                <td style="text-align:center">${wePay}% / ${dbtPct}%</td>
                <td style="text-align:right;color:#dc2626;font-weight:600">${fmt(dbtAmt,cur)}</td>
                <td>${escHtml(d.note||'')}</td>
            </tr>`;
        }).join('');

        const payRows = payments.map((p,i) => {
            const local = p.currency==='USD'
                ? `$${parseFloat(p.amount_local).toLocaleString('en-US',{minimumFractionDigits:2})} × ${p.exchange_rate}`
                : '';
            return `<tr>
                <td>${i+1}</td><td>${p.entry_date}</td><td>${payTypeName(p.pay_type, lang)}</td>
                <td style="text-align:right">${local}</td>
                <td style="text-align:right;color:#16a34a;font-weight:600">${fmt(p.amount_iqd,'IQD')}</td>
                <td>${escHtml(p.note||'')}</td>
            </tr>`;
        }).join('');

        const w = window.open('','_blank');
        w.document.write(AutoI18n.translateDoc(`<!DOCTYPE html><html><head><meta charset="UTF-8">
        <title>${tL('cc_report_title')} — ${escHtml(activeContract.company_name)}</title>
        <style>
            body{font-family:Arial,sans-serif;margin:1.5cm;color:#111;font-size:11pt}
            h1{font-size:1.3rem;margin-bottom:.2rem}
            h2{font-size:1rem;margin:1.5rem 0 .5rem;background:#1e293b;color:#fff;padding:.4rem .7rem;border-radius:4px}
            .meta{color:#555;font-size:.85rem;margin-bottom:1.2rem}
            table{width:100%;border-collapse:collapse;font-size:.82rem;margin-bottom:1rem}
            th{background:#334155;color:#fff;padding:.4rem .5rem;text-align:left}
            td{border-bottom:1px solid #e2e8f0;padding:.35rem .5rem}
            .summary{display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;margin-bottom:1.2rem}
            .sum-box{border:1px solid #cbd5e1;border-radius:6px;padding:.5rem .7rem}
            .sum-label{font-size:.75rem;color:#64748b;display:block}
            .sum-val{font-size:1rem;font-weight:700}
            .red{color:#dc2626}.green{color:#16a34a}.blue{color:#2563eb}
            @media print{@page{margin:0;size:A4}button{display:none}}
        </style></head><body>
        <h1>🏗️ ${tL('cc_report_title')}</h1>
        <div class="meta">
            ${tL('cc_company_label')}: <strong>${escHtml(activeContract.company_name)}</strong>
            ${activeContract.project_name ? ' | '+tL('cc_project_label')+': <strong>'+escHtml(activeContract.project_name)+'</strong>' : ''}
            | ${tL('cc_started')}: <strong>${activeContract.start_date||'—'}</strong>
        </div>
        <div class="summary">
            <div class="sum-box"><span class="sum-label">${tL('cc_total_delivered')}</span><span class="sum-val">${fmt(totals.total_amount,cur)}</span></div>
            <div class="sum-box"><span class="sum-label">${tL('cc_total_m3')}</span><span class="sum-val">${(parseFloat(totals.total_m3)||0).toLocaleString('en-US',{minimumFractionDigits:1})} m³</span></div>
            <div class="sum-box"><span class="sum-label">${tL('cc_total_upfront_paid')}</span><span class="sum-val blue">${fmt(totals.pay_portion,cur)}</span></div>
            <div class="sum-box"><span class="sum-label">${tL('cc_total_debt_to_us')}</span><span class="sum-val">${fmt(totals.debt_portion,cur)}</span></div>
            <div class="sum-box"><span class="sum-label">${tL('cc_total_payments_received')}</span><span class="sum-val green">${fmt(totals.total_paid,cur)}</span></div>
            <div class="sum-box"><span class="sum-label">${tL('cc_stat_remaining_debt')}</span><span class="sum-val red">${fmt(totals.remaining_debt,cur)}</span></div>
        </div>
        <h2>${tL('cc_concrete_deliveries')}</h2>
        <table><thead><tr><th>#</th><th>${tL('date')}</th><th>${tL('cc_th_grade')}</th><th>${tL('cc_th_qty_m3')}</th><th>${tL('unit_price')}</th><th>${tL('total')}</th><th>${tL('cc_th_split_pct')}</th><th>${tL('cc_th_debt_amount')}</th><th>${tL('note')}</th></tr></thead>
        <tbody>${delRows}</tbody></table>
        <h2>${tL('cc_payments_against_debt')}</h2>
        <table><thead><tr><th>#</th><th>${tL('date')}</th><th>${tL('type')}</th><th>${tL('cc_th_amount_local')}</th><th>${tL('cc_th_amount_iqd')}</th><th>${tL('note')}</th></tr></thead>
        <tbody>${payRows}</tbody></table>
        <script>window.print();<\/script></body></html>`, lang));
        w.document.close();
    };

    // ---- Invoice ----
    const printInvoice = (lang) => {
        if (!lang) {
            showLangPickerDialog(l => printInvoice(l));
            return;
        }
        if (!activeContract) return;
        const cur      = activeContract.currency || 'IQD';
        const rate     = parseFloat(activeContract.exchange_rate) || 1480;
        const invoiceNo = 'CDSI-' + Date.now().toString().slice(-6);
        const issueDate = AutoI18n.tr(new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' }), lang);
        const m3Total   = (parseFloat(totals.total_m3)||0).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:2});

        const isRtl = lang !== 'en';
        const endAlign = isRtl ? 'left' : 'right';
        const tL = key => tIn(key, lang);

        const fmtI = (n, decimals = 0) => (parseFloat(n)||0).toLocaleString('en-US',{minimumFractionDigits:decimals,maximumFractionDigits:decimals});
        const money = (n) => cur === 'USD' ? `$${fmtI(n, 2)}` : `${fmtI(n, 0)} IQD`;
        const moneySub = (n) => cur === 'USD'
            ? `≈ ${fmtI((parseFloat(n)||0) * rate, 0)} IQD`
            : `≈ $${fmtI((parseFloat(n)||0) / rate, 2)}`;

        const delRows = deliveries.map((d, i) => {
            const wePay  = parseFloat(d.we_pay_pct ?? 30);
            const dbtPct = parseFloat(d.debt_pct   ?? 70);
            const dbtAmt = (parseFloat(d.total_amount)||0) * dbtPct / 100;
            const bg = i % 2 === 0 ? '#fff' : '#f7f9ff';
            return `<tr style="background:${bg}">
                <td style="text-align:center;color:#94a3b8;width:36px">${i+1}</td>
                <td>${escHtml(d.entry_date||'')}</td>
                <td><strong>${escHtml(d.grade||'—')}</strong></td>
                <td style="text-align:center">${(parseFloat(d.quantity_m3)||0).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:3})} m³</td>
                <td style="text-align:${endAlign}">${money(d.unit_price)}</td>
                <td style="text-align:${endAlign};font-weight:600">${money(d.total_amount)}<br><small>${moneySub(d.total_amount)}</small></td>
                <td style="text-align:center"><span style="color:#2563eb">${wePay}%</span> / <span style="color:#dc2626">${dbtPct}%</span></td>
                <td style="text-align:${endAlign};color:#dc2626;font-weight:700">${money(dbtAmt)}<br><small>${moneySub(dbtAmt)}</small></td>
                <td style="color:#64748b">${escHtml(d.note||'—')}</td>
            </tr>`;
        }).join('') || `<tr><td colspan="9" style="text-align:center;padding:2rem;color:#999">${tL('cc_no_deliveries_recorded')}</td></tr>`;

        const payRows = payments.map((p, i) => {
            const bg = i % 2 === 0 ? '#fff' : '#f7f9ff';
            const amountLogged = p.currency === 'USD'
                ? `$${fmtI(parseFloat(p.amount_local), 2)} × ${p.exchange_rate} = ${fmtI(parseFloat(p.amount_iqd), 0)} IQD`
                : `${fmtI(parseFloat(p.amount_iqd), 0)} IQD`;
            return `<tr style="background:${bg}">
                <td style="text-align:center;color:#94a3b8;width:36px">${i+1}</td>
                <td>${escHtml(p.entry_date||'')}</td>
                <td><span style="background:#e8f5e9;color:#16a34a;border-radius:999px;padding:2px 10px;font-size:10px;font-weight:700;text-transform:uppercase">${payTypeName(p.pay_type, lang)}</span></td>
                <td style="text-align:${endAlign};color:#16a34a;font-weight:700">${amountLogged}</td>
                <td style="color:#64748b">${escHtml(p.note||'—')}</td>
            </tr>`;
        }).join('') || `<tr><td colspan="5" style="text-align:center;padding:2rem;color:#999">${tL('cc_no_payments_recorded')}</td></tr>`;
        const win = window.open('', '_blank');
        win.document.write(`<!DOCTYPE html><html lang="${lang}" dir="${isRtl?'rtl':'ltr'}"><head>
        <meta charset="UTF-8"><title>${tL('cc_invoice_subtitle')} — ${escHtml(activeContract.company_name)}</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
        <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:'Inter',sans-serif;background:#fff;color:#1a2540;font-size:13px;line-height:1.5;position:relative;overflow-x:hidden}
        .g{position:fixed;width:0;height:0;border-style:solid;z-index:0}
        .g1{top:0;left:0;border-width:160px 140px 0 0;border-color:#1a3a8f transparent transparent transparent}
        .g2{top:0;left:0;border-width:110px 90px 0 0;border-color:#c8d6f0 transparent transparent transparent}
        .g3{top:0;right:0;border-width:0 190px 140px 0;border-color:transparent #e0e8f8 transparent transparent}
        .g4{top:0;right:0;border-width:0 130px 100px 0;border-color:transparent #c8d6f0 transparent transparent}
        .g5{bottom:0;left:0;border-width:0 0 130px 160px;border-color:transparent transparent #1a3a8f transparent}
        .g6{bottom:0;left:0;border-width:0 0 80px 100px;border-color:transparent transparent #c8d6f0 transparent}
        .g7{bottom:0;right:0;border-width:0 120px 160px 0;border-color:transparent #1a3a8f transparent transparent}
        .g8{bottom:0;right:0;border-width:0 80px 100px 0;border-color:transparent #c8d6f0 transparent transparent}
        .page{position:relative;z-index:1;max-width:820px;margin:0 auto;padding:60px 56px}
        .inv-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:36px}
        .inv-title{font-size:44px;font-weight:900;color:#1a2540;letter-spacing:-2px;text-transform:uppercase;line-height:1.05}
        .inv-title span{display:block;font-size:13px;font-weight:600;letter-spacing:.15em;color:#1a3a8f;text-transform:uppercase;margin-top:4px}
        .co-block{text-align:right}
        .co-logo{width:72px;height:auto;margin:0 0 8px auto;display:block}
        .co-name{font-size:15px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
        .co-sub{font-size:10px;color:#7a91b0;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}
        .divider{height:2px;background:linear-gradient(90deg,#1a3a8f 0%,#c8d6f0 60%,transparent 100%);margin:28px 0}
        .inv-meta{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px;gap:2rem}
        .label-sm{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:6px}
        .client-name{font-size:18px;font-weight:800;color:#1a2540;text-transform:uppercase;letter-spacing:-.3px}
        .client-sub{font-size:12px;color:#4a5d75;margin-top:3px}
        .pills{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
        .pill{background:#f0f4ff;border:1px solid #d0d9f0;border-radius:999px;padding:3px 10px;font-size:10px;font-weight:600;color:#1a3a8f}
        .inv-numbers{text-align:right;font-size:12.5px;color:#4a5d75;min-width:200px}
        .inv-numbers strong{color:#1a2540;font-weight:700}
        .section-title{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;
            background:#f0f4ff;border-left:3px solid #1a3a8f;padding:.45rem .9rem;margin:24px 0 10px;border-radius:0 6px 6px 0}
        table{width:100%;border-collapse:collapse;margin-bottom:4px}
        thead tr{background:#1a3a8f;color:#fff}
        thead th{padding:10px 12px;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.1em}
        tbody td{padding:9px 12px;border-bottom:1px solid #edf1f8;font-size:11.5px;color:#2d3a5e;vertical-align:middle}
        tbody td small{font-size:10px;color:#999;display:block;margin-top:1px}
        .inv-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:22px;margin-top:32px}
        .sig-line{width:160px;border-top:1px solid #cbd5e1;margin-top:36px;padding-top:5px;font-size:10px;color:#94a3b8;text-align:center}
        /* RTL overrides */
        [dir="rtl"] .co-block{text-align:left}
        [dir="rtl"] .co-logo{margin:0 0 8px 0}
        [dir="rtl"] .inv-numbers{text-align:left}
        [dir="rtl"] .inv-title{letter-spacing:0}
        [dir="rtl"] .section-title{border-left:none;border-right:3px solid #1a3a8f;border-radius:6px 0 0 6px}
        @media print{@page{margin:0;size:A4}body,thead tr,.g{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
        </style>${AutoI18n.docHead(lang)}</head><body>
        <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
        <div class="g g5"></div><div class="g g6"></div><div class="g g7"></div><div class="g g8"></div>
        <div class="page">
            <div class="inv-top">
                <div class="inv-title">${tL('cc_invoice_title')}<span>${tL('cc_invoice_subtitle')}</span></div>
                <div class="co-block">
                    <img src="../assets/img/logo.jpg" class="co-logo" alt="NUN Logo">
                    <div class="co-name">${AutoI18n.tr('NUN Company', lang)}</div>
                    <div class="co-sub">${tL('cc_ready_mix')}</div>
                </div>
            </div>
            <div class="divider"></div>
            <div class="inv-meta">
                <div>
                    <div class="label-sm">${tL('cc_issued_to')}:</div>
                    <div class="client-name">${escHtml(activeContract.company_name)}</div>
                    ${activeContract.project_name ? `<div class="client-sub"><strong>${tL('cc_project_label')}:</strong> ${escHtml(activeContract.project_name)}</div>` : ''}
                    <div class="pills">
                        <span class="pill">${deliveries.length} ${tL('cc_stat_deliveries')}</span>
                        <span class="pill">${m3Total} m³</span>
                        <span class="pill">${payments.length} ${tL('cc_payments_history')}</span>
                    </div>
                </div>
                <div class="inv-numbers">
                    <strong>${tL('cc_invoice_no')}:</strong> ${invoiceNo}<br>
                    <strong>${tL('date')}:</strong> ${issueDate}<br>
                    <strong>${tL('cc_started')}:</strong> <bdi>${activeContract.start_date || '—'}</bdi><br>
                    <strong>${tL('cc_currency_label')}:</strong> ${cur}<br>
                    <strong>${tL('cc_rate_label')}:</strong> ${tL('cc_rate_value')} ${fmtI(rate, 0)} IQD
                </div>
            </div>

            <div class="section-title">${tL('cc_concrete_deliveries')}</div>
            <table>
                <thead><tr>
                    <th style="width:36px">#</th>
                    <th>${tL('date')}</th><th>${tL('cc_th_grade')}</th>
                    <th style="text-align:center">M³</th>
                    <th style="text-align:${endAlign}">${tL('unit_price')}</th>
                    <th style="text-align:${endAlign}">${tL('total')}</th>
                    <th style="text-align:center">${tL('cc_th_split_pct')}</th>
                    <th style="text-align:${endAlign}">${tL('cc_th_debt_amount')}</th>
                    <th>${tL('note')}</th>
                </tr></thead>
                <tbody>${delRows}</tbody>
            </table>

            <div class="section-title">${tL('cc_payments_history')}</div>
            <table>
                <thead><tr>
                    <th style="width:36px">#</th>
                    <th>${tL('date')}</th><th>${tL('type')}</th>
                    <th style="text-align:${endAlign}">${tL('cc_th_amount_logged')}</th>
                    <th>${tL('note')}</th>
                </tr></thead>
                <tbody>${payRows}</tbody>
            </table>

            <div class="inv-footer">
                <div>
                    <div class="label-sm">${tL('cc_generated_by')}</div>
                    <div style="font-size:11.5px;color:#4a5d75">${tL('cc_system_name')}<br>
                        <strong style="color:#1a3a8f">${issueDate}</strong></div>
                    <div class="sig-line">${tL('cc_auth_signature')}</div>
                </div>
                <div style="text-align:${endAlign}">
                    <div class="sig-line" style="margin-inline-start:auto">${tL('cc_client_signature')}</div>
                </div>
            </div>
        </div>
        <script>setTimeout(() => window.print(), 700);<\/script>
        </body></html>`);
        win.document.close();
    };

    const backToContracts = () => {
        activeContract = null;
        document.getElementById('contraction-detail-view').classList.add('hidden');
        document.getElementById('contraction-contracts-view').classList.remove('hidden');
        loadContracts();
    };

    // ============================================================
    //  INIT
    // ============================================================
    const init = () => {
        // Delivery preview auto-calc (quantity, price, split %)
        ['cd-quantity','cd-price','cd-save-pct'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', calcDeliveryPreview);
        });
        const cdCur = document.getElementById('cd-currency');
        if (cdCur) cdCur.addEventListener('change', calcDeliveryPreview);

        // Payment IQD auto-calc
        ['cpay-amount','cpay-rate','cpay-currency'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', calcPaymentIqd);
            if (el) el.addEventListener('change', calcPaymentIqd);
        });

        // Default start date
        const sd = document.getElementById('nc-start-date');
        if (sd && !sd.value) sd.value = new Date().toISOString().slice(0,10);

        // Default delivery date and split %
        const dd = document.getElementById('cd-date');
        if (dd && !dd.value) dd.value = new Date().toISOString().slice(0,10);
        const sp = document.getElementById('cd-save-pct');
        if (sp && !sp.value) sp.value = '30';
        const dpEl = document.getElementById('cd-debt-pct');
        if (dpEl) dpEl.value = '70';

        // Hide 'New Contract' button and forms for viewers
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const newContractBtn = document.querySelector('[onclick*="new-contract-panel"]');
        if (newContractBtn) newContractBtn.style.display = canEdit ? '' : 'none';
        const newContractPanel = document.getElementById('new-contract-panel');
        if (newContractPanel && !canEdit) newContractPanel.style.display = 'none';

        loadContracts();
    };

    return {
        init, loadContracts, openContract, backToContracts,
        saveContract, saveDelivery, savePayment,
        editDelivery, cancelDeliveryEdit,
        deleteDelivery, deletePayment, deleteContract,
        calcDeliveryTotal, calcDeliveryPreview, calcPaymentIqd,
        printReport, printInvoice
    };
})();

function initContractionModule() { ContractionModule.init(); }
