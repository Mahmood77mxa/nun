// ============================================================
//  contraction-debt.js — Contraction Debt Module
//  Tracks debt entries and payments per company/contractor.
// ============================================================

const ContractionDebtModule = (() => {
    'use strict';

    let companies        = [];
    let entries          = [];
    let activePayments   = [];
    let activeEntry      = null;
    let activeCompany    = null;
    let editingCompanyId = null;
    let editingEntryId   = null;
    let editingPaymentId = null;

    // ---- API helper ----
    const api = async (params, body = null) => {
        const url  = 'api.php?' + new URLSearchParams(params).toString();
        const opts = body
            ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
            : {};
        const r = await fetch(url, opts);
        return r.json();
    };

    const fmt = (n, d = 2) => (parseFloat(n) || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const dual = (iqd, usd) => `${fmt(iqd, 0)} IQD<br><small style="color:var(--text-secondary);font-size:.72em;">≈ $${fmt(usd, 2)}</small>`;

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
    //  INIT — called by openModule('contraction-debt')
    // ============================================================
    const init = async () => {
        showView('cdebt-companies-view');
        updateSidebarNav('contraction-debt-module');
        await loadCompanies();
        const today = new Date().toISOString().slice(0, 10);
        ['cdb-date', 'cdb-pay-date'].forEach(id => {
            const el = document.getElementById(id);
            if (el && !el.value) el.value = today;
        });

        // Hide create forms for viewers
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        ['cdb-company-form-card', 'cdb-form-card'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = canEdit ? '' : 'none';
        });
    };

    // ============================================================
    //  COMPANIES
    // ============================================================
    const openCompanies = async () => {
        showView('cdebt-companies-view');
        updateSidebarNav('contraction-debt-module');
        await loadCompanies();
    };

    const loadCompanies = async () => {
        try {
            const res = await api({ action: 'get_cdebt_companies' });
            if (res.error) { showToast(res.error, 'error'); return; }
            companies = res.companies || [];
            renderCompaniesTable();
        } catch (e) {
            console.error('ContractionDebtModule.loadCompanies', e);
        }
    };

    const renderCompaniesTable = () => {
        const tbody = document.getElementById('cdb-companies-tbody');
        if (!tbody) return;

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';

        if (!companies.length) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-secondary);">${canEdit ? 'No companies registered yet.' : 'No data here.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = companies.map((c, i) => {
            const netStyle = c.net_iqd > 0.01
                ? 'color:#ef4444;font-weight:700;'
                : 'color:#22c55e;font-weight:700;';

            return `<tr>
                <td>${i + 1}</td>
                <td style="font-weight:600;">${c.name}</td>
                <td style="color:var(--text-secondary);">${c.phone || '—'}</td>
                <td>${fmt(c.entries_iqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(c.entries_usd, 2)}</small></td>
                <td style="color:#22c55e;">${fmt(c.paid_iqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(c.paid_usd, 2)}</small></td>
                <td style="${netStyle}">${fmt(c.net_iqd, 0)} IQD<br><small style="color:var(--text-secondary);font-weight:400;">≈ $${fmt(c.net_usd, 2)}</small></td>
                <td style="text-align:right;white-space:nowrap;">
                    <button class="btn btn-primary btn-sm" onclick="ContractionDebtModule.viewCompanyAccounting('${c.id}','${c.name.replace(/'/g, "\\'")}')" style="margin-right:.3rem;">
                        <i class="fa-solid fa-receipt"></i> Accounting
                    </button>
                    ${canEdit ? `
                    <button class="btn btn-secondary btn-sm" onclick="ContractionDebtModule.editCompany('${c.id}')" style="margin-right:.3rem;">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="ContractionDebtModule.deleteCompany('${c.id}')" style="color:#ef4444;border-color:rgba(239,68,68,.3);">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
                </td>
            </tr>`;
        }).join('');
    };

    const saveCompany = async () => {
        const name  = document.getElementById('cdb-company-name')?.value.trim();
        const phone = document.getElementById('cdb-company-phone')?.value.trim() || '';
        const note  = document.getElementById('cdb-company-note')?.value.trim()  || '';

        if (!name) { showToast('Company name is required.', 'warn'); return; }

        const res = await api({ action: 'save_cdebt_company' }, { id: editingCompanyId || '', name, phone, note });
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast(editingCompanyId ? 'Company updated.' : 'Company saved.', 'success');
        cancelCompanyEdit();
        await loadCompanies();
    };

    const editCompany = (id) => {
        const c = companies.find(x => x.id === id);
        if (!c) return;
        editingCompanyId = id;
        document.getElementById('cdb-company-editing-id').value = c.id;
        document.getElementById('cdb-company-name').value        = c.name;
        document.getElementById('cdb-company-phone').value       = c.phone || '';
        document.getElementById('cdb-company-note').value        = c.note  || '';

        const titleEl = document.getElementById('cdb-company-form-title');
        if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-pen"></i> Edit Company';
        const cancelBtn = document.getElementById('cdb-company-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';
        document.getElementById('cdb-company-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const cancelCompanyEdit = () => {
        editingCompanyId = null;
        ['cdb-company-editing-id','cdb-company-name','cdb-company-phone','cdb-company-note'].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = '';
        });
        const titleEl = document.getElementById('cdb-company-form-title');
        if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-plus"></i> New Company / File';
        const cancelBtn = document.getElementById('cdb-company-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'none';
    };

    const deleteCompany = (id) => {
        showConfirm('Delete this company? (entries will remain)', async () => {
            const res = await api({ action: 'delete_cdebt_company', id });
            if (res.error) { showToast(res.error, 'error'); return; }
            showToast('Company deleted.', 'success');
            await loadCompanies();
        });
    };

    // ============================================================
    //  ENTRIES (Accounting view for a company)
    // ============================================================
    const viewCompanyAccounting = async (companyId, companyName) => {
        activeCompany = { id: companyId, name: companyName };
        showView('cdebt-module');
        updateSidebarNav('contraction-debt-module');

        const titleEl = document.getElementById('cdb-company-title');
        if (titleEl) titleEl.textContent = companyName;

        // Re-apply viewer restrictions (hide create forms for viewers)
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const formCard = document.getElementById('cdb-form-card');
        if (formCard) formCard.style.display = canEdit ? '' : 'none';

        await loadEntries(companyId);

        const today = new Date().toISOString().slice(0, 10);
        const dateEl = document.getElementById('cdb-date');
        if (dateEl && !dateEl.value) dateEl.value = today;
    };

    const backToCompanies = () => {
        showView('cdebt-companies-view');
        updateSidebarNav('contraction-debt-module');
        loadCompanies();
    };

    const loadEntries = async (companyId) => {
        const cid = companyId || activeCompany?.id;
        if (!cid) return;
        try {
            const res = await api({ action: 'get_cdebt_entries', company_id: cid });
            if (res.error) { showToast(res.error, 'error'); return; }
            entries = res.entries || [];
            renderEntriesTable();
            renderStats();
        } catch (e) {
            console.error('ContractionDebtModule.loadEntries', e);
        }
    };

    const renderStats = () => {
        const totalIqd = entries.reduce((s, e) => s + parseFloat(e.total_iqd || 0), 0);
        const totalUsd = entries.reduce((s, e) => s + parseFloat(e.total_usd || 0), 0);
        const paidIqd  = entries.reduce((s, e) => s + parseFloat(e.paid_iqd  || 0), 0);
        const paidUsd  = entries.reduce((s, e) => s + parseFloat(e.paid_usd  || 0), 0);
        const balIqd   = totalIqd - paidIqd;
        const balUsd   = totalUsd - paidUsd;

        const s = id => document.getElementById(id);
        if (s('cdb-stat-count'))   s('cdb-stat-count').textContent  = entries.length + ' entries';
        if (s('cdb-stat-total'))   s('cdb-stat-total').innerHTML    = dual(totalIqd, totalUsd);
        if (s('cdb-stat-paid'))    s('cdb-stat-paid').innerHTML     = dual(paidIqd, paidUsd);
        if (s('cdb-stat-balance')) s('cdb-stat-balance').innerHTML  = dual(balIqd, balUsd);
    };

    const renderEntriesTable = () => {
        const tbody = document.getElementById('cdb-tbody');
        if (!tbody) return;

        const search   = (document.getElementById('cdb-search')?.value   || '').toLowerCase();
        const dateFrom = document.getElementById('cdb-date-from')?.value || '';
        const dateTo   = document.getElementById('cdb-date-to')?.value   || '';

        const filtered = entries.filter(e => {
            const ds = (e.entry_date || '').slice(0, 10);
            if (dateFrom && ds < dateFrom) return false;
            if (dateTo   && ds > dateTo)   return false;
            if (search) {
                const txt = `${e.description} ${e.invoice} ${e.note}`.toLowerCase();
                if (!txt.includes(search)) return false;
            }
            return true;
        });

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        if (!filtered.length) {
            tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:2rem;color:var(--text-secondary);">${canEdit ? 'No entries found.' : 'No data here.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map((e, i) => {
            const balIqd = parseFloat(e.balance_iqd || 0);
            const isPaid  = balIqd <= 0.01;
            const isPartial = !isPaid && parseFloat(e.paid_iqd || 0) > 0;
            const statusHtml = isPaid
                ? '<span style="color:#22c55e;font-weight:600;">PAID</span>'
                : isPartial
                    ? '<span style="color:#f59e0b;font-weight:600;">PARTIAL</span>'
                    : '<span style="color:#ef4444;font-weight:600;">UNPAID</span>';

            const mcaDisplay = e.monthly_contract_amount != null && e.monthly_contract_amount !== ''
                ? `<br><small style="color:var(--text-secondary);">Contract: ${fmt(e.monthly_contract_amount, 0)} / mo</small>`
                : '';

            return `<tr>
                <td>${i + 1}</td>
                <td>${e.entry_date || '—'}</td>
                <td style="font-weight:600;">${e.description || '—'}${mcaDisplay}</td>
                <td style="color:var(--text-secondary);">${e.invoice || '—'}</td>
                <td>${fmt(parseFloat(e.amount), 2)} ${e.currency}</td>
                <td style="color:#22c55e;">${fmt(e.paid_iqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(e.paid_usd, 2)}</small></td>
                <td style="color:${isPaid ? '#22c55e' : '#ef4444'};">${fmt(e.balance_iqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(e.balance_usd, 2)}</small></td>
                <td>${statusHtml}</td>
                <td style="text-align:right;white-space:nowrap;">
                    <button class="btn btn-primary btn-sm" onclick="ContractionDebtModule.openPayments('${e.id}')" style="margin-right:.3rem;">
                        <i class="fa-solid fa-money-bill-wave"></i>
                    </button>
                    ${canEdit ? `
                    <button class="btn btn-secondary btn-sm" onclick="ContractionDebtModule.editEntry('${e.id}')" style="margin-right:.3rem;">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="ContractionDebtModule.deleteEntry('${e.id}')" style="color:#ef4444;border-color:rgba(239,68,68,.3);">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
                </td>
            </tr>`;
        }).join('');
    };

    const saveEntry = async () => {
        const date  = document.getElementById('cdb-date')?.value          || '';
        const desc  = document.getElementById('cdb-description')?.value.trim() || '';
        const amt   = parseFloat(document.getElementById('cdb-amount')?.value || 0);
        const cur   = document.getElementById('cdb-currency')?.value       || 'IQD';
        const exR   = parseFloat(document.getElementById('cdb-exchange-rate')?.value || 1480);
        const mcaRaw = document.getElementById('cdb-monthly-contract-amount')?.value;
        const mca   = mcaRaw !== '' && mcaRaw != null ? parseFloat(mcaRaw) : '';
        const inv   = document.getElementById('cdb-invoice')?.value.trim() || '';
        const note  = document.getElementById('cdb-note')?.value.trim()    || '';

        if (!date || !desc || !amt) {
            showToast('Date, description and amount are required.', 'warn');
            return;
        }

        const body = { company_id: activeCompany?.id, date, description: desc, amount: amt, currency: cur, exchange_rate: exR, monthly_contract_amount: mca, invoice: inv, note };
        if (editingEntryId) body.id = editingEntryId;

        const res = await api({ action: editingEntryId ? 'update_cdebt_entry' : 'save_cdebt_entry' }, body);
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast(editingEntryId ? 'Entry updated.' : 'Entry saved.', 'success');
        cancelEntryEdit();
        await loadEntries();
    };

    const editEntry = (id) => {
        const e = entries.find(x => x.id === id);
        if (!e) return;
        editingEntryId = id;
        document.getElementById('cdb-editing-id').value                    = e.id;
        document.getElementById('cdb-date').value                          = e.entry_date   || '';
        document.getElementById('cdb-description').value                   = e.description  || '';
        document.getElementById('cdb-amount').value                        = e.amount;
        document.getElementById('cdb-currency').value                      = e.currency     || 'IQD';
        document.getElementById('cdb-exchange-rate').value                 = e.exchange_rate || '';
        document.getElementById('cdb-monthly-contract-amount').value       = e.monthly_contract_amount != null ? e.monthly_contract_amount : '';
        document.getElementById('cdb-invoice').value         = e.invoice      || '';
        document.getElementById('cdb-note').value            = e.note         || '';

        const titleEl = document.getElementById('cdb-form-title');
        if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-pen"></i> Edit Debt Entry';
        const saveBtn = document.getElementById('cdb-save-btn');
        if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Entry';
        const cancelBtn = document.getElementById('cdb-form-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';
        document.getElementById('cdb-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const cancelEntryEdit = () => {
        editingEntryId = null;
        ['cdb-editing-id','cdb-description','cdb-amount','cdb-exchange-rate','cdb-monthly-contract-amount','cdb-invoice','cdb-note'].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = '';
        });
        const cur = document.getElementById('cdb-currency'); if (cur) cur.value = 'IQD';
        const today = new Date().toISOString().slice(0, 10);
        const dateEl = document.getElementById('cdb-date'); if (dateEl) dateEl.value = today;

        const titleEl = document.getElementById('cdb-form-title');
        if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-plus"></i> New Debt Entry';
        const saveBtn = document.getElementById('cdb-save-btn');
        if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Entry';
        const cancelBtn = document.getElementById('cdb-form-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'none';
    };

    const deleteEntry = (id) => {
        showConfirm('Delete this entry and all its payments?', async () => {
            const res = await api({ action: 'delete_cdebt_entry', id });
            if (res.error) { showToast(res.error, 'error'); return; }
            showToast('Entry deleted.', 'success');
            await loadEntries();
        });
    };

    // ============================================================
    //  PAYMENTS
    // ============================================================
    const openPayments = async (entryId) => {
        activeEntry = entries.find(e => e.id === entryId) || null;
        if (!activeEntry) return;

        showView('cdebt-payments-view');
        updateSidebarNav('contraction-debt-module');

        const titleEl = document.getElementById('cdb-pay-title');
        if (titleEl) titleEl.textContent = activeEntry.description || entryId;

        updatePaymentSummary();

        const today = new Date().toISOString().slice(0, 10);
        const payDateEl = document.getElementById('cdb-pay-date');
        if (payDateEl && !payDateEl.value) payDateEl.value = today;
        document.getElementById('cdb-pay-entry-id').value = entryId;

        // Hide payment form for viewers
        const canEditPay = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const payFormCard = document.getElementById('cdb-pay-form-card');
        if (payFormCard) payFormCard.style.display = canEditPay ? '' : 'none';

        await loadPayments(entryId);
    };

    const backToEntries = () => {
        showView('cdebt-module');
        updateSidebarNav('contraction-debt-module');
    };

    const updatePaymentSummary = () => {
        if (!activeEntry) return;
        const s = id => document.getElementById(id);
        const rate   = parseFloat(activeEntry.exchange_rate) || 1480;
        const totIqd = parseFloat(activeEntry.total_iqd || activeEntry.amount || 0);
        const totUsd = parseFloat(activeEntry.total_usd || totIqd / rate || 0);
        const paidIqd = parseFloat(activeEntry.paid_iqd || 0);
        const paidUsd = parseFloat(activeEntry.paid_usd || 0);
        const balIqd  = totIqd - paidIqd;
        const balUsd  = totUsd - paidUsd;

        if (s('cdb-pay-total'))   s('cdb-pay-total').innerHTML   = dual(totIqd, totUsd);
        if (s('cdb-pay-paid'))    s('cdb-pay-paid').innerHTML    = dual(paidIqd, paidUsd);
        if (s('cdb-pay-balance')) s('cdb-pay-balance').innerHTML = dual(balIqd, balUsd);
    };

    const loadPayments = async (entryId) => {
        try {
            const res = await api({ action: 'get_cdebt_payments', entry_id: entryId });
            if (res.error) { showToast(res.error, 'error'); return; }
            activePayments = res.payments || [];
            renderPaymentsTable();
        } catch (e) {
            console.error('ContractionDebtModule.loadPayments', e);
        }
    };

    const renderPaymentsTable = () => {
        const tbody = document.getElementById('cdb-pay-tbody');
        if (!tbody) return;

        const canEditPay = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        if (!activePayments.length) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-secondary);">${canEditPay ? 'No payments recorded yet.' : 'No data here.'}</td></tr>`;
            return;
        }

        const canEdit = canEditPay;

        tbody.innerHTML = activePayments.map((p, i) => {
            const exRate = parseFloat(p.exchange_rate) || 1480;
            const amtIqd = parseFloat(p.amount_iqd || (p.currency === 'IQD' ? p.amount : parseFloat(p.amount) * exRate));
            const amtUsd = parseFloat(p.amount_usd || amtIqd / exRate);

            const editBtn = canEdit
                ? `<button class="btn btn-secondary btn-sm" onclick="ContractionDebtModule.editPayment('${p.id}')" style="margin-right:.3rem;"><i class="fa-solid fa-pen"></i></button>
                   <button class="btn btn-secondary btn-sm" onclick="ContractionDebtModule.deletePayment('${p.id}')" style="color:#ef4444;border-color:rgba(239,68,68,.3);"><i class="fa-solid fa-trash"></i></button>`
                : '';

            return `<tr>
                <td>${i + 1}</td>
                <td>${p.payment_date || '—'}</td>
                <td style="color:#22c55e;">${fmt(amtIqd, 0)} IQD</td>
                <td style="color:var(--text-secondary);">$${fmt(amtUsd, 2)}</td>
                <td>${p.invoice || '—'}</td>
                <td>${p.note || '—'}</td>
                <td style="text-align:right;white-space:nowrap;">${editBtn}</td>
            </tr>`;
        }).join('');
    };

    const savePayment = async () => {
        const entryId = document.getElementById('cdb-pay-entry-id')?.value || '';
        const date    = document.getElementById('cdb-pay-date')?.value      || '';
        const amount  = parseFloat(document.getElementById('cdb-pay-amount')?.value || 0);
        const cur     = document.getElementById('cdb-pay-currency')?.value  || 'IQD';
        const exR     = parseFloat(document.getElementById('cdb-pay-exchange-rate')?.value || 1480);
        const inv     = document.getElementById('cdb-pay-invoice')?.value.trim() || '';
        const note    = document.getElementById('cdb-pay-note')?.value.trim()    || '';

        if (!date || !amount) { showToast('Date and amount are required.', 'warn'); return; }

        const body = { entry_id: entryId, date, amount, currency: cur, exchange_rate: exR, invoice: inv, note };
        if (editingPaymentId) body.id = editingPaymentId;

        const res = await api({ action: editingPaymentId ? 'update_cdebt_payment' : 'save_cdebt_payment' }, body);
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast(editingPaymentId ? 'Payment updated.' : 'Payment recorded.', 'success');
        cancelPaymentEdit();
        await loadEntries();
        if (activeEntry) {
            const fresh = entries.find(e => e.id === activeEntry.id);
            if (fresh) { activeEntry = fresh; updatePaymentSummary(); }
        }
        await loadPayments(entryId);
    };

    const editPayment = (id) => {
        const p = activePayments.find(x => x.id === id);
        if (!p) return;
        editingPaymentId = id;
        document.getElementById('cdb-pay-date').value          = p.payment_date  || '';
        document.getElementById('cdb-pay-amount').value        = p.amount;
        document.getElementById('cdb-pay-currency').value      = p.currency      || 'IQD';
        document.getElementById('cdb-pay-exchange-rate').value = p.exchange_rate || '';
        document.getElementById('cdb-pay-invoice').value       = p.invoice       || '';
        document.getElementById('cdb-pay-note').value          = p.note          || '';

        const saveBtn = document.getElementById('cdb-pay-save-btn');
        if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Payment';
        const cancelBtn = document.getElementById('cdb-pay-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';
    };

    const cancelPaymentEdit = () => {
        editingPaymentId = null;
        ['cdb-pay-amount','cdb-pay-exchange-rate','cdb-pay-invoice','cdb-pay-note'].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = '';
        });
        const cur = document.getElementById('cdb-pay-currency'); if (cur) cur.value = 'IQD';
        const today = new Date().toISOString().slice(0, 10);
        const dateEl = document.getElementById('cdb-pay-date'); if (dateEl) dateEl.value = today;

        const saveBtn = document.getElementById('cdb-pay-save-btn');
        if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-money-bill-wave"></i> Record Payment';
        const cancelBtn = document.getElementById('cdb-pay-cancel-btn');
        if (cancelBtn) cancelBtn.style.display = 'none';
    };

    const deletePayment = (id) => {
        showConfirm('Delete this payment?', async () => {
            const res = await api({ action: 'delete_cdebt_payment', id });
            if (res.error) { showToast(res.error, 'error'); return; }
            showToast('Payment deleted.', 'success');
            await loadEntries();
            if (activeEntry) {
                const fresh = entries.find(e => e.id === activeEntry.id);
                if (fresh) { activeEntry = fresh; updatePaymentSummary(); }
            }
            await loadPayments(activeEntry?.id || '');
        });
    };

    return {
        init, openCompanies,
        saveCompany, editCompany, cancelCompanyEdit, deleteCompany,
        viewCompanyAccounting, backToCompanies,
        renderEntriesTable, saveEntry, editEntry, cancelEntryEdit, deleteEntry,
        openPayments, backToEntries,
        savePayment, editPayment, cancelPaymentEdit, deletePayment,
    };
})();
