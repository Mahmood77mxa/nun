// ============================================================
//  gasoline-accounting.js — Gasoline Accounting Module
//  Baghdad Construction — tracks deliveries with barrel pricing
//  and records payments per entry.
// ============================================================

const GasolineModule = (() => {
    'use strict';

    let entries        = [];   // all gasoline entries from API
    let activeEntry    = null; // entry currently shown in payments view
    let activePayments = [];   // payments for the current entry
    let editingPaymentId = null; // payment being edited
    let companies      = [];   // gasoline company files
    let editingCompanyId = null;
    let activeMonth    = null; // selected month filter 'YYYY-MM' or null

    // English branch name, read before setLanguage() translates the page title
    const BRANCH = document.title.split('—')[0].trim() || 'Construction';

    // ---- API helper ----
    const api = async (params, body = null) => {
        const url = 'api.php?' + new URLSearchParams(params).toString();
        const opts = body
            ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
            : {};
        const r = await fetch(url, opts);
        return r.json();
    };

    // ---- Formatting ----
    const fmtNum = (n, decimals = 2) => {
        const v = parseFloat(n) || 0;
        return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    };

    // ============================================================
    //  INIT — called by openModule('gasoline-acct') in nav.js
    // ============================================================
    const init = async () => {
        // Always open companies/files first, then user clicks "Back to Gasoline" for entries
        showView('gasoline-acct-companies-view');
        updateSidebarNav('gasoline-acct-module');
        await loadCompanies();
        // Pre-load entries in background so the entries page is ready
        loadEntries();
        // Set today as default date for new entry
        const dateEl = document.getElementById('gsl-date');
        if (dateEl && !dateEl.value) dateEl.value = new Date().toISOString().slice(0, 10);
        const payDateEl = document.getElementById('gsl-pay-date');
        if (payDateEl && !payDateEl.value) payDateEl.value = new Date().toISOString().slice(0, 10);

        // Hide create forms for viewers
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        ['gsl-company-form-card', 'gasoline-form-card'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = canEdit ? '' : 'none';
        });
    };

    // ============================================================
    //  LOAD + RENDER ENTRIES LIST
    // ============================================================
    const loadEntries = async () => {
        try {
            const res = await api({ action: 'get_gasoline_entries' });
            if (res.error) { showToast(res.error, 'error'); return; }
            entries = res.entries || [];
            renderTable();
            renderStats();
            buildMonthButtons();
            // Update home card stat
            const statEl = document.getElementById('stat-gasoline-acct-entries');
            if (statEl) statEl.textContent = entries.length;
            const statTotalEl = document.getElementById('stat-gasoline-acct-total');
            if (statTotalEl) {
                const tot = entries.reduce((s, e) => s + toIQD(parseFloat(e.total || 0), e.currency || 'IQD', parseFloat(e.exchange_rate)), 0);
                statTotalEl.textContent = fmtNum(tot, 0);
            }
        } catch (e) {
            console.error('GasolineModule.loadEntries', e);
        }
    };

    const dualCur = (iqd, usd) =>
        `${fmtNum(iqd, 0)} IQD<br><small style="color:var(--text-secondary);font-size:.72em;">≈ $${fmtNum(usd, 2)}</small>`;

    const renderStats = () => {
        const filtered     = getFilteredEntries();
        const totalLiters  = filtered.reduce((s, e) => s + parseFloat(e.liter      || 0), 0);
        const totalCostIqd = filtered.reduce((s, e) => s + parseFloat(e.total_iqd  || e.total || 0), 0);
        const totalCostUsd = filtered.reduce((s, e) => s + parseFloat(e.total_usd  || 0), 0);
        const totalPaidIqd = filtered.reduce((s, e) => s + parseFloat(e.paid_iqd   || e.paid  || 0), 0);
        const totalPaidUsd = filtered.reduce((s, e) => s + parseFloat(e.paid_usd   || 0), 0);
        const balIqd       = totalCostIqd - totalPaidIqd;
        const balUsd       = totalCostUsd - totalPaidUsd;

        const s = id => document.getElementById(id);
        if (s('gsl-stat-liters'))  s('gsl-stat-liters').textContent  = fmtNum(totalLiters, 2) + ' L';
        if (s('gsl-stat-count'))   s('gsl-stat-count').textContent   = entries.length + ' ' + t('entries');
        if (s('gsl-stat-total'))   s('gsl-stat-total').innerHTML     = dualCur(totalCostIqd, totalCostUsd);
        if (s('gsl-stat-paid'))    s('gsl-stat-paid').innerHTML      = dualCur(totalPaidIqd, totalPaidUsd);
        if (s('gsl-stat-balance')) s('gsl-stat-balance').innerHTML   = dualCur(balIqd, balUsd);
    };

    // Rows shown in the table, also used by printReport
    const getTableEntries = () => {
        const search   = (document.getElementById('gsl-search')?.value   || '').toLowerCase();
        const dateFrom = document.getElementById('gsl-date-from')?.value || '';
        const dateTo   = document.getElementById('gsl-date-to')?.value   || '';

        return entries.filter(e => {
            const text = ((e.location || '') + ' ' + (e.note || '')).toLowerCase();
            if (search && !text.includes(search)) return false;
            if (dateFrom && e.entry_date < dateFrom) return false;
            if (dateTo   && e.entry_date > dateTo)   return false;
            return true;
        });
    };

    const renderTable = () => {
        const tbody = document.getElementById('gsl-tbody');
        if (!tbody) return;
        const filtered = getTableEntries();

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="13" style="text-align:center; padding:2rem; color:var(--text-secondary);">${canEdit ? t('no_gasoline_entries') : 'No data here.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map((e, i) => {
            const exRate   = parseFloat(e.exchange_rate) || 1480;
            const totalIqd = parseFloat(e.total_iqd  || e.total   || 0);
            const totalUsd = parseFloat(e.total_usd  || (totalIqd / exRate));
            const paidIqd  = parseFloat(e.paid_iqd   || e.paid    || 0);
            const paidUsd  = parseFloat(e.paid_usd   || (paidIqd  / exRate));
            const balIqd   = parseFloat(e.balance_iqd || e.balance || 0);
            const balUsd   = parseFloat(e.balance_usd || (balIqd   / exRate));

            const badgeStyle = balIqd <= 0.01
                ? 'background:rgba(34,197,94,.15);color:#22c55e;border:1px solid rgba(34,197,94,.3);'
                : 'background:rgba(239,68,68,.12);color:#ef4444;border:1px solid rgba(239,68,68,.3);';
            const badgeText = balIqd <= 0.01 ? t('paid') : t('unpaid');

            return `<tr>
                <td>${i + 1}</td>
                <td>${e.entry_date || '—'}</td>
                <td>${e.location || '—'}</td>
                <td>${e.site_location || '—'}</td>
                <td>${e.invoice || '—'}</td>
                <td>${fmtNum(e.liter, 2)} L</td>
                <td>${fmtNum(e.capacity, 4)}</td>
                <td>${fmtNum(e.m_per_barrel, 4)}</td>
                <td>${fmtNum(e.price_per_barrel, 2)} ${e.currency || 'IQD'}</td>
                <td>${fmtNum(e.price_per_liter, 4)} ${e.currency || 'IQD'}</td>
                <td>${fmtNum(totalIqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmtNum(totalUsd, 2)}</small></td>
                <td style="color:#22c55e;">${fmtNum(paidIqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmtNum(paidUsd, 2)}</small></td>
                <td>
                    <span style="display:inline-block; font-size:.7rem; font-weight:700; padding:.15rem .5rem; border-radius:99px; ${badgeStyle}">${badgeText}</span>
                    <div style="font-size:.78rem; color:var(--text-secondary); margin-top:.2rem;">${fmtNum(balIqd, 0)} IQD<br>≈ $${fmtNum(balUsd, 2)}</div>
                </td>
                <td style="text-align:right; white-space:nowrap;">
                    <button class="btn btn-primary btn-sm" onclick="GasolineModule.openPayments('${e.id}')" style="background:#22c55e; border-color:#22c55e;">
                        <i class="fa-solid fa-money-bill-wave"></i> ${canEdit ? t('record_payment') : 'View Payments'}
                    </button>
                    ${canEdit ? `
                    <button class="btn btn-secondary btn-sm" onclick="GasolineModule.editEntry('${e.id}')" style="margin-left:.3rem;">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="GasolineModule.deleteEntry('${e.id}')" style="margin-left:.3rem; color:#ef4444; border-color:rgba(239,68,68,.3);">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
                </td>
            </tr>`;
        }).join('');
    };

    // ============================================================
    //  AUTO-CALCULATE Price/Liter and Total
    // ============================================================
    const recalc = () => {
        const liter   = parseFloat(document.getElementById('gsl-liter')?.value)        || 0;
        const cap     = parseFloat(document.getElementById('gsl-capacity')?.value)     || 0;
        const pbarrel = parseFloat(document.getElementById('gsl-price-barrel')?.value) || 0;

        const barrels = cap > 0 ? liter / cap : 0;
        const ppl     = cap > 0 ? pbarrel / cap : 0;
        const total   = liter * ppl;

        // Auto-fill m/barrel (total barrels = liter ÷ capacity)
        const mEl = document.getElementById('gsl-m-per-barrel');
        if (mEl) mEl.value = barrels > 0 ? fmtNum(barrels, 4) : '';

        const cur = document.getElementById('gsl-currency')?.value || 'IQD';
        const suffix = cur === 'USD' ? ' USD' : ' IQD';

        const s = id => document.getElementById(id);
        if (s('gsl-preview-ppl'))    s('gsl-preview-ppl').textContent    = ppl   > 0 ? fmtNum(ppl, 4) + suffix : '—';
        if (s('gsl-preview-liters')) s('gsl-preview-liters').textContent = liter > 0 ? fmtNum(liter, 2) + ' L'  : '—';
        if (s('gsl-preview-total'))  s('gsl-preview-total').textContent  = total > 0 ? fmtNum(total, 0) + suffix : '—';
    };

    // ============================================================
    //  SAVE / UPDATE ENTRY
    // ============================================================
    const saveEntry = async () => {
        const editingId = document.getElementById('gsl-editing-id')?.value || '';
        const date      = document.getElementById('gsl-date')?.value;
        const liter     = parseFloat(document.getElementById('gsl-liter')?.value)        || 0;
        const capacity  = parseFloat(document.getElementById('gsl-capacity')?.value)     || 0;
        const mPerBarrel= parseFloat(document.getElementById('gsl-m-per-barrel')?.value) || 0;
        const priceBarrel= parseFloat(document.getElementById('gsl-price-barrel')?.value)|| 0;

        if (!date)     { showToast('Please enter a date.', 'warn');     return; }
        if (!liter)    { showToast('Please enter liters.', 'warn');     return; }
        if (!capacity) { showToast('Please enter capacity.', 'warn');   return; }
        if (!priceBarrel){ showToast('Please enter price/barrel.', 'warn'); return; }

        const payload = {
            id:               editingId,
            date:             date,
            location:         document.getElementById('gsl-location')?.value      || '',
            site_location:    document.getElementById('gsl-site-location')?.value || '',
            liter:            liter,
            capacity:         capacity,
            m_per_barrel:     mPerBarrel,
            price_per_barrel: priceBarrel,
            currency:         document.getElementById('gsl-currency')?.value     || 'IQD',
            exchange_rate:    parseFloat(document.getElementById('gsl-exchange-rate')?.value) || 1480,
            invoice:          document.getElementById('gsl-invoice')?.value      || '',
            note:             document.getElementById('gsl-note')?.value         || '',
        };

        const action = editingId ? 'update_gasoline_entry' : 'save_gasoline_entry';
        const res = await api({ action }, payload);
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast(editingId ? t('entry_updated') : t('entry_saved'), 'success');
        clearForm();
        await loadEntries();
    };

    // ============================================================
    //  EDIT
    // ============================================================
    const editEntry = (id) => {
        const e = entries.find(x => x.id === id);
        if (!e) return;

        const s = eid => document.getElementById(eid);
        s('gsl-editing-id').value      = e.id;
        s('gsl-date').value            = e.entry_date       || '';
        s('gsl-location').value        = e.location         || '';
        if (s('gsl-site-location')) s('gsl-site-location').value = e.site_location || '';
        s('gsl-liter').value           = e.liter            || '';
        s('gsl-capacity').value        = e.capacity         || '';
        s('gsl-m-per-barrel').value    = e.m_per_barrel     || '';
        s('gsl-price-barrel').value    = e.price_per_barrel || '';
        s('gsl-currency').value        = e.currency         || 'IQD';
        s('gsl-exchange-rate').value   = e.exchange_rate    || '';
        if (s('gsl-invoice')) s('gsl-invoice').value = e.invoice || '';
        s('gsl-note').value            = e.note             || '';

        const titleEl = s('gsl-form-title');
        if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-pen"></i> ${t('edit_entry')}`;
        const cancelBtn = s('gasoline-form-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';

        recalc();
        s('gasoline-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const cancelEdit = () => {
        clearForm();
    };

    const clearForm = () => {
        const s = eid => document.getElementById(eid);
        ['gsl-editing-id','gsl-location','gsl-site-location','gsl-liter','gsl-capacity',
         'gsl-m-per-barrel','gsl-price-barrel','gsl-exchange-rate','gsl-invoice','gsl-note'].forEach(id => {
            const el = s(id); if (el) el.value = '';
        });
        s('gsl-date').value    = new Date().toISOString().slice(0, 10);
        s('gsl-currency').value = 'IQD';

        const titleEl = s('gsl-form-title');
        if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-plus"></i> ${t('new_gasoline_entry')}`;
        const cancelBtn = s('gasoline-form-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'none';

        recalc();
    };

    // ============================================================
    //  DELETE ENTRY
    // ============================================================
    const deleteEntry = (id) => {
        showConfirm(t('confirm_delete_gas_entry'), async () => {
            const res = await api({ action: 'delete_gasoline_entry', id });
            if (res.error) { showToast(res.error, 'error'); return; }
            showToast(t('cc_deleted'), 'success');
            await loadEntries();
        });
    };

    // ============================================================
    //  PAYMENTS VIEW
    // ============================================================
    const openPayments = async (id) => {
        activeEntry = entries.find(e => e.id === id);
        if (!activeEntry) return;

        showView('gasoline-acct-payments-view');

        const s = eid => document.getElementById(eid);
        const loc = activeEntry.location || activeEntry.entry_date || id;
        if (s('gsl-pay-title')) s('gsl-pay-title').textContent = loc;
        if (s('gsl-pay-entry-id')) s('gsl-pay-entry-id').value = id;
        if (s('gsl-pay-date') && !s('gsl-pay-date').value)
            s('gsl-pay-date').value = new Date().toISOString().slice(0, 10);

        updatePaymentSummary();
        await loadPayments(id);

        // Hide form for viewers
        const addForm = s('gsl-add-payment-form');
        if (addForm && typeof currentUserRole !== 'undefined' && currentUserRole === 'viewer') {
            addForm.style.display = 'none';
        }
    };

    const backToList = () => {
        activeEntry = null;
        showView('gasoline-acct-module');
        updateSidebarNav('gasoline-acct-module');
    };

    const updatePaymentSummary = () => {
        if (!activeEntry) return;
        const s   = eid => document.getElementById(eid);
        const exR = parseFloat(activeEntry.exchange_rate) || 1480;

        const totalIqd = parseFloat(activeEntry.total_iqd  || activeEntry.total   || 0);
        const totalUsd = parseFloat(activeEntry.total_usd  || (totalIqd / exR));
        const paidIqd  = parseFloat(activeEntry.paid_iqd   || activeEntry.paid    || 0);
        const paidUsd  = parseFloat(activeEntry.paid_usd   || (paidIqd  / exR));
        const balIqd   = parseFloat(activeEntry.balance_iqd || activeEntry.balance || 0);
        const balUsd   = parseFloat(activeEntry.balance_usd || (balIqd   / exR));

        const dual = (iqd, usd) => `${fmtNum(iqd, 0)} IQD / $${fmtNum(usd, 2)}`;
        if (s('gsl-pay-total'))   s('gsl-pay-total').textContent   = dual(totalIqd, totalUsd);
        if (s('gsl-pay-paid'))    s('gsl-pay-paid').textContent    = dual(paidIqd,  paidUsd);
        if (s('gsl-pay-balance')) s('gsl-pay-balance').textContent = dual(balIqd,   balUsd);
    };

    const loadPayments = async (entryId) => {
        const res = await api({ action: 'get_gasoline_payments', entry_id: entryId });
        if (res.error) { showToast(res.error, 'error'); return; }

        activePayments = res.payments || [];
        const tbody = document.getElementById('gsl-pay-tbody');
        if (!tbody) return;

        if (activePayments.length === 0) {
            const canEditCheck = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--text-secondary);">${canEditCheck ? t('cc_no_payments') : 'No data here.'}</td></tr>`;
            return;
        }

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        tbody.innerHTML = activePayments.map((p, i) => {
            const exR    = parseFloat(p.exchange_rate) || 1480;
            const amtIqd = p.currency === 'IQD' ? parseFloat(p.amount) : parseFloat(p.amount) * exR;
            const amtUsd = p.currency === 'USD' ? parseFloat(p.amount) : parseFloat(p.amount) / exR;
            return `<tr id="gsl-pay-row-${p.id}">
                <td>${i + 1}</td>
                <td>${p.payment_date || '—'}</td>
                <td style="color:#22c55e; font-weight:600;">${fmtNum(amtIqd, 0)} IQD</td>
                <td style="color:#4f8ef7; font-weight:600;">$${fmtNum(amtUsd, 2)}</td>
                <td>${p.invoice || '—'}</td>
                <td>${p.note || '—'}</td>
                <td style="text-align:right; white-space:nowrap;">
                    ${canEdit ? `
                    <button class="btn btn-secondary btn-sm" onclick="GasolineModule.editPayment('${p.id}')" style="margin-right:.3rem;">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="GasolineModule.deletePayment('${p.id}')" style="color:#ef4444; border-color:rgba(239,68,68,.3);">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
                </td>
            </tr>`;
        }).join('');
    };

    // ============================================================
    //  EDIT PAYMENT — populate form with existing data
    // ============================================================
    const editPayment = (id) => {
        const p = activePayments.find(x => x.id === id);
        if (!p) return;

        editingPaymentId = id;

        const s = eid => document.getElementById(eid);
        if (s('gsl-pay-date'))          s('gsl-pay-date').value          = p.payment_date   || '';
        if (s('gsl-pay-amount'))        s('gsl-pay-amount').value        = p.amount         || '';
        if (s('gsl-pay-currency'))      s('gsl-pay-currency').value      = p.currency       || 'IQD';
        if (s('gsl-pay-exchange-rate')) s('gsl-pay-exchange-rate').value = p.exchange_rate  || '';
        if (s('gsl-pay-invoice'))       s('gsl-pay-invoice').value       = p.invoice        || '';
        if (s('gsl-pay-note'))          s('gsl-pay-note').value          = p.note           || '';

        // Update form header
        const header = document.querySelector('#gsl-add-payment-form .data-form')?.previousElementSibling;
        if (header) header.innerHTML = `
            <h3 style="margin:0; font-size:1rem;"><i class="fa-solid fa-pen"></i> ${t('edit_payment')}</h3>
            <button class="btn btn-secondary btn-sm" onclick="GasolineModule.cancelPaymentEdit()">${t('cancel')}</button>`;

        // Highlight the row being edited
        document.querySelectorAll('[id^="gsl-pay-row-"]').forEach(r => r.style.background = '');
        const row = document.getElementById(`gsl-pay-row-${id}`);
        if (row) row.style.background = 'rgba(234,179,8,.08)';

        s('gsl-add-payment-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const cancelPaymentEdit = () => {
        editingPaymentId = null;
        ['gsl-pay-amount', 'gsl-pay-exchange-rate', 'gsl-pay-invoice', 'gsl-pay-note'].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = '';
        });
        const dateEl = document.getElementById('gsl-pay-date');
        if (dateEl) dateEl.value = new Date().toISOString().slice(0, 10);
        const curEl = document.getElementById('gsl-pay-currency');
        if (curEl) curEl.value = 'IQD';

        const header = document.querySelector('#gsl-add-payment-form .data-form')?.previousElementSibling;
        if (header) header.innerHTML = `<h3 style="margin:0; font-size:1rem;"><i class="fa-solid fa-plus"></i> ${t('record_payment')}</h3>`;

        document.querySelectorAll('[id^="gsl-pay-row-"]').forEach(r => r.style.background = '');
    };

    // ============================================================
    //  SAVE PAYMENT
    // ============================================================
    const savePayment = async () => {
        const entryId = document.getElementById('gsl-pay-entry-id')?.value;
        const date    = document.getElementById('gsl-pay-date')?.value;
        const amount  = parseFloat(document.getElementById('gsl-pay-amount')?.value) || 0;

        if (!entryId) { showToast('No entry selected.', 'warn'); return; }
        if (!date)    { showToast('Please enter a payment date.', 'warn'); return; }
        if (!amount)  { showToast('Please enter an amount.', 'warn'); return; }

        const payload = {
            id:            editingPaymentId || undefined,
            entry_id:      entryId,
            date:          date,
            amount:        amount,
            currency:      document.getElementById('gsl-pay-currency')?.value       || 'IQD',
            exchange_rate: parseFloat(document.getElementById('gsl-pay-exchange-rate')?.value) || 1480,
            invoice:       document.getElementById('gsl-pay-invoice')?.value        || '',
            note:          document.getElementById('gsl-pay-note')?.value           || '',
        };

        const action = editingPaymentId ? 'update_gasoline_payment' : 'save_gasoline_payment';
        const res = await api({ action }, payload);
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast(editingPaymentId ? t('entry_updated') : t('cc_payment_recorded'), 'success');
        cancelPaymentEdit();

        await loadEntries();
        if (activeEntry) {
            activeEntry = entries.find(e => e.id === activeEntry.id) || activeEntry;
            updatePaymentSummary();
            await loadPayments(entryId);
        }
    };

    // ============================================================
    //  DELETE PAYMENT
    // ============================================================
    const deletePayment = (id) => {
        showConfirm(t('cc_confirm_delete_payment'), async () => {
            const res = await api({ action: 'delete_gasoline_payment', id });
            if (res.error) { showToast(res.error, 'error'); return; }
            showToast(t('cc_deleted'), 'success');

            await loadEntries();
            if (activeEntry) {
                activeEntry = entries.find(e => e.id === activeEntry.id) || activeEntry;
                updatePaymentSummary();
                await loadPayments(activeEntry.id);
            }
        });
    };

    // ============================================================
    //  EXPORT ENTRIES TO EXCEL (CSV)
    // ============================================================
    const exportEntries = () => {
        const filtered = getFilteredEntries();
        if (!filtered.length) { showToast('No entries to export.', 'warn'); return; }

        const headers = ['#','Date','Name','Location','Invoice','Liter (L)','Capacity','m/barrel',
                         'Price/Barrel','Price/Liter','Total IQD','Total USD','Paid IQD','Balance IQD','Currency','Note'];
        const rows = filtered.map((e, i) => {
            return [
                i + 1, e.entry_date || '', e.location || '', e.site_location || '', e.invoice || '',
                parseFloat(e.liter).toFixed(4),
                parseFloat(e.capacity).toFixed(4),
                parseFloat(e.m_per_barrel).toFixed(4),
                parseFloat(e.price_per_barrel).toFixed(2),
                parseFloat(e.price_per_liter).toFixed(6),
                parseFloat(e.total_iqd || e.total).toFixed(2),
                (parseFloat(e.total_usd || 0)).toFixed(2),
                parseFloat(e.paid_iqd  || e.paid    || 0).toFixed(2),
                parseFloat(e.balance_iqd || e.balance || 0).toFixed(2),
                e.currency || 'IQD',
                e.note || ''
            ];
        });

        const esc = v => `"${String(v).replace(/"/g, '""')}"`;
        const csv = [
            [`"Gasoline Accounting — Entries"`, `"${BRANCH}"`, `"Exported: ${new Date().toLocaleDateString()}"`],
            [],
            headers.map(esc),
            ...rows.map(r => r.map(esc))
        ].map(r => r.join(',')).join('\r\n');

        const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href = url; a.download = 'gasoline-accounting.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    const getFilteredEntries = () => {
        const search   = (document.getElementById('gsl-search')?.value   || '').toLowerCase();
        const dateFrom = document.getElementById('gsl-date-from')?.value || '';
        const dateTo   = document.getElementById('gsl-date-to')?.value   || '';
        return entries.filter(e => {
            const text = ((e.location || '') + ' ' + (e.note || '') + ' ' + (e.invoice || '')).toLowerCase();
            if (search && !text.includes(search)) return false;
            if (dateFrom && e.entry_date < dateFrom) return false;
            if (dateTo   && e.entry_date > dateTo)   return false;
            if (activeMonth && !(e.entry_date || '').startsWith(activeMonth)) return false;
            return true;
        });
    };

    // ============================================================
    //  PRINT INVOICE (styled, matching invoice.js design)
    // ============================================================
    const printInvoice = (lang) => {
        if (!lang) {
            showLangPickerDialog(l => printInvoice(l));
            return;
        }
        const filtered = getFilteredEntries();
        if (!filtered.length) { showToast('No entries to generate invoice.', 'warn'); return; }

        const branch    = AutoI18n.tr(BRANCH, lang);
        const issueDate = AutoI18n.tr(new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' }), lang);
        const invoiceNo = 'GSL-' + Date.now().toString().slice(-6);

        const isRtl = lang !== 'en';
        const dir   = isRtl ? 'rtl' : 'ltr';

        const L = { ar: {
            invoice:'فاتورة', invoiceSub:'⛽ محاسبة الوقود',
            company:'شركة نون', branchLabel:'فرع',
            projLoc:'المشروع / الموقع', deliveries:'تسليم',
            invoiceNo:'رقم الفاتورة:', dateLabel:'التاريخ:', branchKey:'الفرع:',
            colDate:'التاريخ / رقم الفاتورة', colLoc:'الاسم', colSiteLoc:'الموقع',
            colLiter:'لتر', colMBarrel:'م/برميل', colPBarrel:'السعر/برميل',
            colPLiter:'السعر/لتر', colIqd:'المجموع (دينار)', colUsd:'المجموع (دولار)',
            totalCost:'إجمالي التكلفة', equivUsd:'≈ ما يعادله بالدولار',
            amtPaid:'المبلغ المدفوع', balDue:'الرصيد المستحق',
            genBy:'أنشئ بواسطة', sysName:'نظام إدارة لوجستكس برو',
            issuedBy:'صادر عن', receivedBy:'مستلم من'
        }, ku: {
            invoice:'پسوڵە', invoiceSub:'⛽ ژمێرکاری بەنزین',
            company:'کۆمپانیای نون', branchLabel:'لق',
            projLoc:'پرۆژە / شوێن', deliveries:'گەیاندن',
            invoiceNo:'ژمارەی پسوڵە:', dateLabel:'بەروار:', branchKey:'لق:',
            colDate:'بەروار / ژمارەی پسوڵە', colLoc:'ناو', colSiteLoc:'شوێن',
            colLiter:'لیتر', colMBarrel:'م/بەرمیل', colPBarrel:'نرخ/بەرمیل',
            colPLiter:'نرخ/لیتر', colIqd:'کۆ (دینار)', colUsd:'کۆ (دۆلار)',
            totalCost:'کۆی تێچوو', equivUsd:'≈ بەرامبەر بە دۆلار',
            amtPaid:'بڕی پارەدراو', balDue:'بڕی ماوە',
            genBy:'دروستکراوە لەلایەن', sysName:'سیستەمی بەڕێوەبردنی لۆجیستیکس پرۆ',
            issuedBy:'دەرکراوە لەلایەن', receivedBy:'وەرگیراوە لەلایەن'
        }, en: {
            invoice:'Invoice', invoiceSub:'⛽ Gasoline Accounting',
            company:'NUN Company', branchLabel:'Branch',
            projLoc:'Project / Location', deliveries:'Deliveries',
            invoiceNo:'Invoice No:', dateLabel:'Date:', branchKey:'Branch:',
            colDate:'Date / Invoice #', colLoc:'Name', colSiteLoc:'Location',
            colLiter:'Liter', colMBarrel:'m/barrel', colPBarrel:'Price/Barrel',
            colPLiter:'Price/Liter', colIqd:'Total (IQD)', colUsd:'Total (USD)',
            totalCost:'Total Cost', equivUsd:'≈ USD Equivalent',
            amtPaid:'Amount Paid', balDue:'BALANCE DUE',
            genBy:'Generated by', sysName:'LogisticsPro Management System',
            issuedBy:'Issued By', receivedBy:'Received By'
        } }[lang];


        const totalLiters  = filtered.reduce((s, e) => s + parseFloat(e.liter      || 0), 0);
        const totalCostIqd = filtered.reduce((s, e) => s + parseFloat(e.total_iqd  || e.total || 0), 0);
        const totalCostUsd = filtered.reduce((s, e) => s + parseFloat(e.total_usd  || 0), 0);
        const totalPaidIqd = filtered.reduce((s, e) => s + parseFloat(e.paid_iqd   || e.paid  || 0), 0);
        const totalPaidUsd = filtered.reduce((s, e) => s + parseFloat(e.paid_usd   || 0), 0);
        const balIqd       = totalCostIqd - totalPaidIqd;
        const balUsd       = totalCostUsd - totalPaidUsd;

        const fmt  = (n, d = 0) => parseFloat(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
        const endAlign = isRtl ? 'left' : 'right';
        const rows = filtered.map((e, i) => {
            const bg = i % 2 === 0 ? '#fff' : '#f7f9ff';
            return `<tr style="background:${bg}">
                <td>${e.entry_date || '—'}<br><small>${e.invoice || '—'}</small></td>
                <td>${e.location || '—'}</td>
                <td>${e.site_location || '—'}</td>
                <td style="text-align:center">${AutoI18n.tr(`${fmt(e.liter, 2)} L`, lang)}</td>
                <td style="text-align:center">${fmt(e.m_per_barrel, 4)}</td>
                <td style="text-align:center">${fmt(e.price_per_barrel, 0)} ${e.currency || 'IQD'}</td>
                <td style="text-align:center">${fmt(e.price_per_liter, 4)}</td>
                <td style="text-align:${endAlign};font-weight:700">${fmt(e.total_iqd || e.total, 0)} IQD</td>
                <td style="text-align:${endAlign};color:#1a3a8f;font-weight:600">$${fmt(e.total_usd, 2)}</td>
            </tr>`;
        }).join('');

        const win = window.open('', '_blank');
        win.document.write(`<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head>
        <meta charset="UTF-8"><title>${L.invoice} — ${branch}</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
        <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:'Inter',sans-serif;background:#fff;color:#1a2540;font-size:13px;line-height:1.5}
        .g{position:fixed;width:0;height:0;border-style:solid;z-index:0}
        .g1{top:0;left:0;border-width:160px 140px 0 0;border-color:#1a3a8f transparent transparent transparent}
        .g2{top:0;left:0;border-width:110px 90px 0 0;border-color:#eab308 transparent transparent transparent}
        .g3{top:0;right:0;border-width:0 190px 140px 0;border-color:transparent #fef9e7 transparent transparent}
        .g4{top:0;right:0;border-width:0 130px 100px 0;border-color:transparent #fde68a transparent transparent}
        .g5{bottom:0;left:0;border-width:0 0 130px 160px;border-color:transparent transparent #1a3a8f transparent}
        .g6{bottom:0;left:0;border-width:0 0 80px 100px;border-color:transparent transparent #eab308 transparent}
        .g7{bottom:0;right:0;border-width:0 120px 160px 0;border-color:transparent #1a3a8f transparent transparent}
        .g8{bottom:0;right:0;border-width:0 80px 100px 0;border-color:transparent #eab308 transparent transparent}
        .page{position:relative;z-index:1;max-width:820px;margin:0 auto;padding:56px}
        .inv-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:36px}
        .inv-title{font-size:52px;font-weight:900;color:#1a2540;letter-spacing:-2px;text-transform:uppercase;line-height:1}
        .inv-sub{font-size:13px;color:#eab308;font-weight:700;text-transform:uppercase;letter-spacing:.1em;margin-top:4px}
        .co-block{text-align:right}
        .co-logo{width:72px;height:auto;margin:0 0 6px auto;display:block;border-radius:6px}
        .co-name{font-size:15px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
        .co-sub{font-size:10px;color:#7a91b0;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}
        .inv-meta{display:flex;justify-content:space-between;margin-bottom:32px;gap:2rem}
        .label-sm{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:6px}
        .info-val{font-size:13px;font-weight:700;color:#1a2540}
        .info-sub{font-size:11px;color:#4a5d75;margin-top:3px}
        .pills{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
        .pill{background:#fef9e7;border:1px solid #fde68a;border-radius:999px;padding:3px 10px;font-size:10px;font-weight:700;color:#92400e}
        .inv-numbers{text-align:right;font-size:12px;color:#4a5d75;line-height:1.8}
        .inv-numbers strong{color:#1a2540;font-weight:700}
        table{width:100%;border-collapse:collapse;margin-bottom:12px}
        thead tr{background:#1a3a8f;color:#fff}
        thead th{padding:10px 12px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em}
        tbody td{padding:9px 12px;border-bottom:1px solid #edf1f8;font-size:12px;color:#2d3a5e;vertical-align:top}
        tbody td small{font-size:10px;color:#999;display:block}
        .tot-wrap{display:flex;justify-content:flex-end;margin-bottom:28px}
        .tot-box{min-width:300px}
        .tot-row{display:flex;justify-content:space-between;padding:6px 12px;font-size:12.5px;color:#4a5d75}
        .tot-row.hi{background:#fef9e7;border-radius:4px;font-weight:600;color:#92400e}
        .tot-row.paid{background:#f0fff4;border-radius:4px;font-weight:600;color:#166534}
        .tot-row.grand{background:#1a3a8f;color:#fff;padding:10px 14px;border-radius:8px;font-weight:700;font-size:14px;margin-top:4px}
        .inv-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:20px;margin-top:8px}
        .sig-line{width:160px;border-top:1.5px solid #1a2540;margin-top:36px;padding-top:6px;font-size:10px;color:#7a91b0;text-align:center}
        /* RTL overrides */
        [dir="rtl"] .co-block{text-align:left}
        [dir="rtl"] .co-logo{margin:0 0 6px 0}
        [dir="rtl"] .inv-numbers{text-align:left}
        [dir="rtl"] .inv-title{letter-spacing:0}
        @media print{@page{margin:0;size:A4}body,thead tr,.g{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
        </style>${AutoI18n.docHead(lang)}</head><body>
        <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
        <div class="g g5"></div><div class="g g6"></div><div class="g g7"></div><div class="g g8"></div>
        <div class="page">
            <div class="inv-top">
                <div>
                    <div class="inv-title">${L.invoice}</div>
                    <div class="inv-sub">${L.invoiceSub}</div>
                </div>
                <div class="co-block">
                    <img src="../assets/img/logo.jpg" class="co-logo" alt="Logo">
                    <div class="co-name">${L.company}</div>
                    <div class="co-sub">${branch} ${L.branchLabel}</div>
                </div>
            </div>
            <div class="inv-meta">
                <div>
                    <div class="label-sm">${L.projLoc}</div>
                    <div class="info-val">${filtered[0]?.location || branch}</div>
                    <div class="info-sub">${filtered[0]?.entry_date || ''} — ${filtered[filtered.length-1]?.entry_date || ''}</div>
                    <div class="pills">
                        <span class="pill">⛽ ${filtered.length} ${L.deliveries}</span>
                        <span class="pill">🧪 ${AutoI18n.tr(`${fmt(totalLiters, 2)} L`, lang)}</span>
                    </div>
                </div>
                <div class="inv-numbers">
                    <strong>${L.invoiceNo}</strong> ${invoiceNo}<br>
                    <strong>${L.dateLabel}</strong> ${issueDate}<br>
                    <strong>${L.branchKey}</strong> ${branch}
                </div>
            </div>
            <table>
                <thead><tr>
                    <th>${L.colDate}</th>
                    <th>${L.colLoc}</th>
                    <th>${L.colSiteLoc}</th>
                    <th style="text-align:center">${L.colLiter}</th>
                    <th style="text-align:center">${L.colMBarrel}</th>
                    <th style="text-align:center">${L.colPBarrel}</th>
                    <th style="text-align:center">${L.colPLiter}</th>
                    <th style="text-align:${endAlign}">${L.colIqd}</th>
                    <th style="text-align:${endAlign}">${L.colUsd}</th>
                </tr></thead>
                <tbody>${rows}</tbody>
            </table>
            <div class="tot-wrap"><div class="tot-box">
                <div class="tot-row hi"><span>${L.totalCost}</span><span>${fmt(totalCostIqd, 0)} IQD</span></div>
                <div class="tot-row"><span>${L.equivUsd}</span><span>$${fmt(totalCostUsd, 2)}</span></div>
                <div class="tot-row paid"><span>${L.amtPaid}</span><span>${fmt(totalPaidIqd, 0)} IQD ($${fmt(totalPaidUsd, 2)})</span></div>
                <div class="tot-row grand"><span>${L.balDue}</span><span>${fmt(balIqd, 0)} IQD</span></div>
                <div class="tot-row" style="justify-content:flex-end;font-size:11px;color:#4a5d75">≈ $${fmt(balUsd, 2)} USD</div>
            </div></div>
            <div class="inv-footer">
                <div>
                    <div class="label-sm">${L.genBy}</div>
                    <div style="font-size:11px;color:#4a5d75">${L.sysName}<br><strong style="color:#1a3a8f">${issueDate}</strong></div>
                </div>
                <div style="display:flex;gap:3rem">
                    <div class="sig-line">${L.issuedBy}</div>
                    <div class="sig-line">${L.receivedBy}</div>
                </div>
            </div>
        </div>
        <script>setTimeout(() => window.print(), 700);<\/script>
        </body></html>`);
        win.document.close();
    };

    // ============================================================
    //  EXPORT PAYMENTS TO EXCEL (CSV)
    // ============================================================
    const exportPayments = () => {
        if (!activePayments.length) { showToast('No payments to export.', 'warn'); return; }

        const loc = activeEntry?.location || activeEntry?.entry_date || 'entry';

        const headers = ['#', 'Date', 'Amount (IQD)', 'Amount (USD)', 'Currency', 'Exchange Rate', 'Invoice', 'Note'];
        const rows = activePayments.map((p, i) => {
            const exR    = parseFloat(p.exchange_rate) || 1480;
            const amtIqd = p.currency === 'IQD' ? parseFloat(p.amount) : parseFloat(p.amount) * exR;
            const amtUsd = p.currency === 'USD' ? parseFloat(p.amount) : parseFloat(p.amount) / exR;
            return [
                i + 1,
                p.payment_date || '',
                amtIqd.toFixed(2),
                amtUsd.toFixed(2),
                p.currency || 'IQD',
                exR,
                p.invoice || '',
                p.note    || ''
            ];
        });

        // Summary rows
        const totalIqd = activePayments.reduce((s, p) => {
            const exR = parseFloat(p.exchange_rate) || 1480;
            return s + (p.currency === 'IQD' ? parseFloat(p.amount) : parseFloat(p.amount) * exR);
        }, 0);
        const totalUsd = activePayments.reduce((s, p) => {
            const exR = parseFloat(p.exchange_rate) || 1480;
            return s + (p.currency === 'USD' ? parseFloat(p.amount) : parseFloat(p.amount) / exR);
        }, 0);

        rows.push([]); // blank row
        rows.push(['', 'TOTAL', totalIqd.toFixed(2), totalUsd.toFixed(2), '', '', '', '']);

        const esc = v => `"${String(v).replace(/"/g, '""')}"`;
        const csv = [
            [`"Gasoline Accounting — Payment History"`, `"${BRANCH}"`, `"Location: ${loc}"`],
            [`"Exported: ${new Date().toLocaleDateString()}"`],
            [],
            headers.map(esc),
            ...rows.map(r => r.map(esc))
        ].map(r => r.join(',')).join('\r\n');

        const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href     = url;
        a.download = `gasoline-accounting-payments.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    // ============================================================
    //  PRINT REPORT
    // ============================================================
    const printReport = (lang) => {
        if (!lang) { showLangPickerDialog(l => printReport(l)); return; }
        // Written in English and then translated: the table on screen is in the screen's language
        const heads = ['#', 'Date', 'Name', 'Location', 'Invoice', 'Liter', 'Capacity', 'm/barrel',
                       'Price/Barrel', 'Price/Liter', 'Total', 'Paid', 'Balance'];
        const rows = getTableEntries().map((e, i) => {
            const exRate = parseFloat(e.exchange_rate) || 1480;
            const cur    = e.currency || 'IQD';
            const total  = parseFloat(e.total_iqd   || e.total   || 0);
            const paid   = parseFloat(e.paid_iqd    || e.paid    || 0);
            const bal    = parseFloat(e.balance_iqd || e.balance || 0);
            const both   = (iqd, usd) => `${fmtNum(iqd, 0)} IQD<br><small>≈ $${fmtNum(usd || iqd / exRate, 2)}</small>`;
            return `<tr>
                <td>${i + 1}</td>
                <td>${e.entry_date || '—'}</td>
                <td>${e.location || '—'}</td>
                <td>${e.site_location || '—'}</td>
                <td>${e.invoice || '—'}</td>
                <td>${fmtNum(e.liter, 2)}</td>
                <td>${fmtNum(e.capacity, 4)}</td>
                <td>${fmtNum(e.m_per_barrel, 4)}</td>
                <td>${fmtNum(e.price_per_barrel, 2)} ${cur}</td>
                <td>${fmtNum(e.price_per_liter, 4)} ${cur}</td>
                <td>${both(total, parseFloat(e.total_usd))}</td>
                <td>${both(paid, parseFloat(e.paid_usd))}</td>
                <td><strong>${bal <= 0.01 ? 'Paid' : 'Unpaid'}</strong><br>${both(bal, parseFloat(e.balance_usd))}</td>
            </tr>`;
        }).join('');
        const win = window.open('', '_blank');
        win.document.write(AutoI18n.translateDoc(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Gasoline Report — ${BRANCH}</title>
            <style>body{font-family:sans-serif;padding:20px;}
            table{width:100%;border-collapse:collapse;font-size:.82rem;}
            th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;}
            th{background:#f3f4f6;font-weight:700;}
            h2{margin-bottom:4px;}
            .sub{color:#666;font-size:.85rem;margin-bottom:14px;}
            @media print{@page{margin:0;size:A4 landscape}body{padding:10mm;}}
            </style></head><body>
            <h2>⛽ Gasoline Accounting — ${BRANCH}</h2>
            <div class="sub">Printed: ${new Date().toLocaleDateString()}</div>
            <table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead>
            <tbody>${rows || `<tr><td colspan="${heads.length}">No entries found.</td></tr>`}</tbody></table>
            </body></html>`, lang));
        win.document.close();
        win.print();
    };

    // ============================================================
    //  MONTH FILTER + PAY DUE
    // ============================================================
    const monthLabel = (ym) => {
        const [y, m] = ym.split('-');
        return new Date(y, m - 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    };

    const buildMonthButtons = () => {
        const bar  = document.getElementById('gsl-month-bar');
        const btns = document.getElementById('gsl-month-btns');
        if (!bar || !btns) return;

        const months = [...new Set(
            entries.map(e => (e.entry_date || '').slice(0, 7)).filter(Boolean)
        )].sort().reverse();

        if (months.length === 0) { bar.style.display = 'none'; return; }
        bar.style.display = '';

        btns.innerHTML = `
            <button class="btn ${!activeMonth ? 'btn-primary' : 'btn-secondary'} btn-sm"
                onclick="GasolineModule.filterByMonth(null)">${t('gsl_all_months')}</button>
            ${months.map(m => `
                <button class="btn ${activeMonth === m ? 'btn-primary' : 'btn-secondary'} btn-sm"
                    onclick="GasolineModule.filterByMonth('${m}')">
                    ${monthLabel(m)}
                </button>`).join('')}`;

        renderMonthSummary();
    };

    const renderMonthSummary = () => {
        const row = document.getElementById('gsl-month-summary-row');
        if (!row) return;
        if (!activeMonth) { row.innerHTML = ''; return; }

        const filtered = getFilteredEntries();
        const totalIqd = filtered.reduce((s, e) => s + parseFloat(e.total_iqd || e.total || 0), 0);
        const paidIqd  = filtered.reduce((s, e) => s + parseFloat(e.paid_iqd  || e.paid  || 0), 0);
        const balIqd   = totalIqd - paidIqd;
        const exRate   = 1480;

        row.innerHTML = `<div style="display:flex; align-items:center; flex-wrap:wrap; gap:1.2rem;
            margin-top:.6rem; padding:.65rem 1rem; border-radius:10px;
            border:1px solid var(--border-color); background:var(--bg-color); font-size:.85rem;">
            <span>Total: <strong>${fmtNum(totalIqd,0)} IQD</strong>
                <small style="color:var(--text-secondary);"> ≈ $${fmtNum(totalIqd/exRate,2)}</small></span>
            <span style="color:#22c55e;">Paid: <strong>${fmtNum(paidIqd,0)} IQD</strong></span>
            <span style="color:#ef4444;">Due: <strong>${fmtNum(balIqd,0)} IQD</strong>
                <small style="color:var(--text-secondary);"> ≈ $${fmtNum(balIqd/exRate,2)}</small></span>
            <button class="btn btn-primary btn-sm" onclick="GasolineModule.openPayDue(${balIqd})"
                style="margin-inline-start:auto; background:#22c55e; border-color:#22c55e;">
                <i class="fa-solid fa-money-bill-wave"></i> ${t('gsl_pay_due')}
            </button>
        </div>`;
    };

    const filterByMonth = (month) => {
        activeMonth = month;
        closePayDue();
        buildMonthButtons();
        renderTable();
        renderStats();
    };

    const openPayDue = (balIqd) => {
        const card = document.getElementById('gsl-pay-due-card');
        if (!card || !activeMonth) return;
        document.getElementById('gsl-pay-due-label').textContent = monthLabel(activeMonth);
        document.getElementById('gsl-due-date').value     = new Date().toISOString().slice(0, 10);
        document.getElementById('gsl-due-amount').value   = Math.round(balIqd);
        document.getElementById('gsl-due-currency').value = 'IQD';
        document.getElementById('gsl-due-invoice').value  = '';
        document.getElementById('gsl-due-note').value     = '';
        card.style.display = '';
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const closePayDue = () => {
        const card = document.getElementById('gsl-pay-due-card');
        if (card) card.style.display = 'none';
    };

    const submitPayDue = async () => {
        const date     = document.getElementById('gsl-due-date')?.value;
        const amount   = parseFloat(document.getElementById('gsl-due-amount')?.value) || 0;
        const currency = document.getElementById('gsl-due-currency')?.value || 'IQD';
        const invoice  = document.getElementById('gsl-due-invoice')?.value || '';
        const note     = document.getElementById('gsl-due-note')?.value    || `Month payment — ${activeMonth}`;

        if (!date)   { showToast('Please enter a payment date.', 'warn'); return; }
        if (!amount) { showToast('Please enter an amount.', 'warn'); return; }

        const unpaid = getFilteredEntries().filter(e => parseFloat(e.balance_iqd || e.balance || 0) > 0.01);
        if (!unpaid.length) { showToast(t('gsl_no_unpaid_this_month'), 'warn'); return; }

        const totalBal   = unpaid.reduce((s, e) => s + parseFloat(e.balance_iqd || e.balance || 0), 0);
        const amountIqd  = currency === 'IQD' ? amount : amount * 1480;

        try {
            await Promise.all(unpaid.map(e => {
                const bal     = parseFloat(e.balance_iqd || e.balance || 0);
                const share   = totalBal > 0 ? (bal / totalBal) * amountIqd : amountIqd / unpaid.length;
                const payAmt  = currency === 'IQD' ? share : share / 1480;
                return api({ action: 'save_gasoline_payment' }, {
                    entry_id: e.id, date, currency,
                    amount:        payAmt.toFixed(4),
                    exchange_rate: 1480,
                    invoice, note,
                });
            }));
            showToast(t('gsl_month_payment_success'), 'success');
            closePayDue();
            await loadEntries();
            buildMonthButtons();
        } catch (err) {
            showToast(t('gsl_month_payment_error'), 'error');
        }
    };

    // ============================================================
    //  COMPANIES / FINANCIAL FILES
    // ============================================================
    const openCompanies = async () => {
        showView('gasoline-acct-companies-view');
        updateSidebarNav('gasoline-acct-module');
        await loadCompanies();
    };

    const backFromCompanies = () => {
        showView('gasoline-acct-module');
        updateSidebarNav('gasoline-acct-module');
    };

    const loadCompanies = async () => {
        try {
            const res = await api({ action: 'get_gasoline_companies' });
            if (res.error) { showToast(res.error, 'error'); return; }
            companies = res.companies || [];
            renderCompaniesTable();
            populateCompanyDatalist();
        } catch (e) {
            console.error('GasolineModule.loadCompanies', e);
        }
    };

    const populateCompanyDatalist = () => {
        const dl = document.getElementById('gsl-company-datalist');
        if (!dl) return;
        dl.innerHTML = companies.map(c => `<option value="${c.name.replace(/"/g, '&quot;')}">`).join('');
    };

    const renderCompaniesTable = () => {
        const tbody = document.getElementById('gsl-companies-tbody');
        if (!tbody) return;

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';

        if (companies.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-secondary);">${canEdit ? t('gsl_no_companies') : 'No data here.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = companies.map((c, i) => {
            const netStyle = c.net_iqd > 0.01
                ? 'color:#ef4444; font-weight:700;'
                : 'color:#22c55e; font-weight:700;';

            return `<tr>
                <td>${i + 1}</td>
                <td style="font-weight:600;">${c.name}</td>
                <td style="color:var(--text-secondary);">${c.phone || '—'}</td>
                <td>${fmtNum(c.entries_iqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmtNum(c.entries_usd, 2)}</small></td>
                <td style="color:#22c55e;">${fmtNum(c.paid_iqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmtNum(c.paid_usd, 2)}</small></td>
                <td style="${netStyle}">${fmtNum(c.net_iqd, 0)} IQD<br><small style="color:var(--text-secondary); font-weight:400;">≈ $${fmtNum(c.net_usd, 2)}</small></td>
                <td style="text-align:right; white-space:nowrap;">
                    <button class="btn btn-primary btn-sm" data-cname="${c.name.replace(/"/g, '&quot;')}" onclick="GasolineModule.viewCompanyAccounting(this.dataset.cname)" style="margin-right:.3rem;">
                        <i class="fa-solid fa-receipt"></i> ${t('gsl_accounting_btn')}
                    </button>
                    ${canEdit ? `
                    <button class="btn btn-secondary btn-sm" onclick="GasolineModule.editCompany('${c.id}')" style="margin-right:.3rem;">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="GasolineModule.deleteCompany('${c.id}')" style="color:#ef4444; border-color:rgba(239,68,68,.3);">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
                </td>
            </tr>`;
        }).join('');
    };

    const saveCompany = async () => {
        const name  = document.getElementById('gsl-company-name')?.value.trim();
        const phone = document.getElementById('gsl-company-phone')?.value.trim() || '';
        const note  = document.getElementById('gsl-company-note')?.value.trim()  || '';

        if (!name) { showToast(t('gsl_name_required'), 'warn'); return; }

        const payload = {
            id: editingCompanyId || '',
            name, phone, note,
        };

        const res = await api({ action: 'save_gasoline_company' }, payload);
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast(editingCompanyId ? t('gsl_company_updated') : t('gsl_company_saved'), 'success');
        cancelCompanyEdit();
        await loadCompanies();
    };

    const editCompany = (id) => {
        const c = companies.find(x => x.id === id);
        if (!c) return;

        editingCompanyId = id;
        const s = eid => document.getElementById(eid);
        s('gsl-company-editing-id').value = c.id;
        s('gsl-company-name').value       = c.name;
        s('gsl-company-phone').value      = c.phone || '';
        s('gsl-company-note').value       = c.note  || '';

        const titleEl = s('gsl-company-form-title');
        if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-pen"></i> ${t('gsl_edit_company')}`;
        const cancelBtn = s('gsl-company-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';

        s('gsl-company-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const cancelCompanyEdit = () => {
        editingCompanyId = null;
        ['gsl-company-editing-id','gsl-company-name','gsl-company-phone','gsl-company-note'].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = '';
        });

        const titleEl = document.getElementById('gsl-company-form-title');
        if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-plus"></i> ${t('gsl_new_company')}`;
        const cancelBtn = document.getElementById('gsl-company-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'none';
    };

    const viewCompanyAccounting = async (name) => {
        showView('gasoline-acct-module');
        updateSidebarNav('gasoline-acct-module');
        // Pre-fill search and location before loading so renderTable picks them up
        const searchEl = document.getElementById('gsl-search');
        if (searchEl) searchEl.value = name;
        const locEl = document.getElementById('gsl-location');
        if (locEl) locEl.value = name;
        // Re-apply viewer restrictions in case user navigated here directly
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const formCard = document.getElementById('gasoline-form-card');
        if (formCard) formCard.style.display = canEdit ? '' : 'none';
        // Always fetch fresh data — renderTable() inside loadEntries will apply the search filter
        await loadEntries();
    };

    const deleteCompany = (id) => {
        showConfirm(t('gsl_delete_company_confirm'), async () => {
            const res = await api({ action: 'delete_gasoline_company', id });
            if (res.error) { showToast(res.error, 'error'); return; }
            showToast(t('gsl_company_deleted'), 'success');
            // Reload both companies and entries so home card stats update to 0
            await Promise.all([loadCompanies(), loadEntries()]);
        });
    };

    const showConfirm = (msg, onConfirm) => {
        if (typeof showConfirmDialog === 'function') {
            showConfirmDialog(msg, onConfirm, 'danger',
                (typeof t === 'function' && t('dialog_confirm_delete')) || 'Confirm Delete',
                (typeof t === 'function' && t('dialog_delete'))         || 'Delete',
                (typeof t === 'function' && t('cancel'))                || 'Cancel');
        } else if (confirm(msg)) {
            onConfirm();
        }
    };

    // ============================================================
    //  PRINT PAYMENT INVOICE — styled receipt for one entry's payments
    // ============================================================
    const printPaymentInvoice = (lang) => {
        if (!activeEntry || !activePayments.length) {
            showToast('No payments to print.', 'warn');
            return;
        }
        if (!lang) { showLangPickerDialog(l => printPaymentInvoice(l)); return; }

        const issueDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
        const invoiceNo = 'PAY-' + Date.now().toString().slice(-6);
        const exRate    = parseFloat(activeEntry.exchange_rate) || 1480;

        const totalIqd  = parseFloat(activeEntry.total_iqd  || activeEntry.total   || 0);
        const paidIqd   = parseFloat(activeEntry.paid_iqd   || activeEntry.paid    || 0);
        const balIqd    = totalIqd - paidIqd;
        const totalUsd  = exRate > 0 ? totalIqd / exRate : 0;
        const paidUsd   = exRate > 0 ? paidIqd  / exRate : 0;
        const balUsd    = exRate > 0 ? balIqd   / exRate : 0;

        const fmt = (n, d = 0) => parseFloat(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

        const rows = activePayments.map((p, i) => {
            const pExR   = parseFloat(p.exchange_rate) || exRate;
            const amtIqd = p.currency === 'IQD' ? parseFloat(p.amount) : parseFloat(p.amount) * pExR;
            const amtUsd = p.currency === 'USD' ? parseFloat(p.amount) : amtIqd / pExR;
            const bg     = i % 2 === 0 ? '#fff' : '#f7f9ff';
            return `<tr style="background:${bg}">
                <td style="text-align:center;font-weight:700;color:#1a3a8f;">${i + 1}</td>
                <td>${p.payment_date || '—'}</td>
                <td style="font-weight:700;color:#15803d;">${fmt(amtIqd, 0)} IQD</td>
                <td style="color:#1a3a8f;">$${fmt(amtUsd, 2)}</td>
                <td>${p.invoice || '—'}</td>
                <td style="color:#666;font-size:11px;">${p.note || '—'}</td>
            </tr>`;
        }).join('');

        const isPaid = balIqd <= 0.01;
        const statusColor  = isPaid ? '#15803d' : '#dc2626';
        const statusBg     = isPaid ? '#dcfce7' : '#fee2e2';
        const statusBorder = isPaid ? '#86efac' : '#fca5a5';
        const statusText   = isPaid ? '✓ FULLY PAID' : '⚠ BALANCE DUE';

        const logoUrl = new URL('../assets/img/logo.jpg', window.location.href).href;

        const html = AutoI18n.translateDoc(`<!DOCTYPE html><html lang="en"><head>
        <meta charset="UTF-8">
        <title>Payment Invoice — ${activeEntry.location || 'Gasoline'}</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
        <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:'Inter',sans-serif;background:#fff;color:#1a2540;font-size:13px;line-height:1.5}
        .g{position:fixed;width:0;height:0;border-style:solid;z-index:0}
        .g1{top:0;left:0;border-width:150px 130px 0 0;border-color:#1a3a8f transparent transparent transparent}
        .g2{top:0;left:0;border-width:100px 85px 0 0;border-color:#eab308 transparent transparent transparent}
        .g3{bottom:0;right:0;border-width:0 120px 150px 0;border-color:transparent #1a3a8f transparent transparent}
        .g4{bottom:0;right:0;border-width:0 80px 100px 0;border-color:transparent #eab308 transparent transparent}
        .page{position:relative;z-index:1;max-width:760px;margin:0 auto;padding:52px 48px}
        .top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px}
        .title{font-size:44px;font-weight:900;color:#1a2540;letter-spacing:-2px;text-transform:uppercase;line-height:1}
        .sub{font-size:12px;color:#eab308;font-weight:700;text-transform:uppercase;letter-spacing:.1em;margin-top:4px}
        .co-block{text-align:right}
        .co-logo{width:68px;height:auto;margin:0 0 6px auto;display:block;border-radius:6px}
        .co-name{font-size:14px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
        .co-sub{font-size:10px;color:#7a91b0;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}
        .meta{display:flex;justify-content:space-between;margin-bottom:26px;gap:1.5rem;flex-wrap:wrap}
        .label-sm{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:5px}
        .info-val{font-size:13px;font-weight:700;color:#1a2540}
        .info-sub{font-size:11px;color:#4a5d75;margin-top:2px}
        .inv-nums{text-align:right;font-size:12px;color:#4a5d75;line-height:1.9}
        .inv-nums strong{color:#1a2540;font-weight:700}
        .entry-box{background:#f0f4ff;border:1px solid #d0d9f0;border-radius:10px;padding:.85rem 1.1rem;margin-bottom:20px;display:flex;flex-wrap:wrap;gap:.6rem 2rem;}
        .entry-box span{font-size:12px;color:#4a5d75} .entry-box strong{color:#1a2540}
        table{width:100%;border-collapse:collapse;margin-bottom:16px}
        thead tr{background:#1a3a8f;color:#fff}
        thead th{padding:9px 12px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;text-align:left}
        tbody td{padding:8px 12px;border-bottom:1px solid #edf1f8;font-size:12px;color:#2d3a5e;vertical-align:middle}
        .tot-wrap{display:flex;justify-content:flex-end;margin-bottom:28px}
        .tot-box{min-width:280px}
        .tot-row{display:flex;justify-content:space-between;padding:5px 12px;font-size:12.5px;color:#4a5d75}
        .tot-row.hi{background:#fef9e7;border-radius:4px;font-weight:600;color:#92400e}
        .tot-row.paid-row{background:#f0fff4;border-radius:4px;font-weight:600;color:#15803d}
        .tot-row.bal{padding:9px 12px;border-radius:8px;font-weight:700;font-size:13px;margin-top:4px;
            background:${statusBg};color:${statusColor};border:1px solid ${statusBorder};}
        .footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:18px;margin-top:6px;align-items:flex-end}
        .sig-line{width:150px;border-top:1.5px solid #1a2540;margin-top:34px;padding-top:5px;font-size:10px;color:#7a91b0;text-align:center}
        @media print{@page{margin:0;size:A4}body,.g,thead tr{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
        </style></head><body>
        <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
        <div class="page">
            <div class="top">
                <div>
                    <div class="title">Invoice</div>
                    <div class="sub">⛽ Gasoline — Payment Receipt</div>
                </div>
                <div class="co-block">
                    <img src="${logoUrl}" class="co-logo" alt="Logo">
                    <div class="co-name">NUN Company</div>
                    <div class="co-sub">${BRANCH}</div>
                </div>
            </div>
            <div class="meta">
                <div>
                    <div class="label-sm">Name / Supplier</div>
                    <div class="info-val">${activeEntry.location || '—'}</div>
                    <div class="info-sub">${activeEntry.entry_date || ''}</div>
                </div>
                <div class="inv-nums">
                    <strong>Invoice No:</strong> ${invoiceNo}<br>
                    <strong>Date:</strong> ${issueDate}<br>
                    <strong>Branch:</strong> ${BRANCH}
                </div>
            </div>
            <div class="entry-box">
                <span>Liters: <strong>${fmt(activeEntry.liter, 2)} L</strong></span>
                <span>Price/Barrel: <strong>${fmt(activeEntry.price_per_barrel, 0)} ${activeEntry.currency || 'IQD'}</strong></span>
                <span>Price/Liter: <strong>${fmt(activeEntry.price_per_liter, 4)}</strong></span>
                <span>Entry Invoice: <strong>${activeEntry.invoice || '—'}</strong></span>
                <span>Total Entry: <strong style="color:#1a3a8f;">${fmt(totalIqd, 0)} IQD</strong></span>
            </div>
            <div class="label-sm" style="margin-bottom:8px;">Payment Records (${activePayments.length})</div>
            <table>
                <thead><tr>
                    <th style="text-align:center;width:36px;">#</th>
                    <th>Date</th>
                    <th>Amount (IQD)</th>
                    <th>Amount (USD)</th>
                    <th>Invoice</th>
                    <th>Note</th>
                </tr></thead>
                <tbody>${rows}</tbody>
            </table>
            <div class="tot-wrap"><div class="tot-box">
                <div class="tot-row hi"><span>Total Delivery Cost</span><span>${fmt(totalIqd, 0)} IQD</span></div>
                <div class="tot-row"><span>≈ USD</span><span>$${fmt(totalUsd, 2)}</span></div>
                <div class="tot-row paid-row"><span>Total Paid</span><span>${fmt(paidIqd, 0)} IQD ($${fmt(paidUsd, 2)})</span></div>
                <div class="tot-row bal"><span>${statusText}</span><span>${fmt(Math.abs(balIqd), 0)} IQD</span></div>
                ${!isPaid ? `<div class="tot-row" style="justify-content:flex-end;font-size:11px;color:#dc2626;">≈ $${fmt(balUsd, 2)} USD remaining</div>` : ''}
            </div></div>
            <div class="footer">
                <div style="font-size:11px;color:#7a91b0;">Generated by LogisticsPro &nbsp;·&nbsp; ${issueDate}</div>
                <div style="display:flex;gap:2.5rem;">
                    <div class="sig-line">Issued By</div>
                    <div class="sig-line">Received By</div>
                </div>
            </div>
        </div>
        <script>setTimeout(()=>window.print(),600);<\/script>
        </body></html>`, lang);

        const blob = new Blob([html], { type: 'text/html' });
        const url  = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    // ---- Expose public API ----
    return { init, recalc, saveEntry, editEntry, cancelEdit, deleteEntry,
             openPayments, backToList, savePayment, deletePayment,
             editPayment, cancelPaymentEdit, exportPayments,
             exportEntries, printInvoice, renderTable, printReport,
             openCompanies, backFromCompanies, saveCompany,
             editCompany, cancelCompanyEdit, deleteCompany,
             viewCompanyAccounting,
             filterByMonth, openPayDue, closePayDue, submitPayDue,
             printPaymentInvoice };
})();
