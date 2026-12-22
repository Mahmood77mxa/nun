// ============================================================
//  material-finance.js — Financial Analysis for Additives, Cement, Stone
//  Tracks payments per entry and shows cost/paid/balance summaries.
// ============================================================

const MaterialFinance = (() => {
    'use strict';

    // Per-module state
    const state = {
        transport: { entries: [], activeEntryId: null, activePayments: [], editingPaymentId: null, companies: [], editingCompanyId: null, activeCompanyFilter: null },
        additives: { entries: [], activeEntryId: null, activePayments: [], editingPaymentId: null, companies: [], editingCompanyId: null, activeCompanyFilter: null },
        cemet:     { entries: [], activeEntryId: null, activePayments: [], editingPaymentId: null, companies: [], editingCompanyId: null, activeCompanyFilter: null },
        stone:     { entries: [], activeEntryId: null, activePayments: [], editingPaymentId: null, companies: [], editingCompanyId: null, activeCompanyFilter: null },
    };

    let activeMod = null;

    // ---- API helper ----
    const api = async (params, body = null) => {
        const url = 'api.php?' + new URLSearchParams(params).toString();
        const opts = body
            ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
            : {};
        const r = await fetch(url, opts);
        return r.json();
    };

    // ---- Number formatting ----
    const fmt = (n, d = 2) =>
        (parseFloat(n) || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

    const dualIqd = (iqd, exRate) => {
        const usd = exRate > 0 ? iqd / exRate : 0;
        return `${fmt(iqd, 0)} IQD<br><small style="color:var(--text-secondary);font-size:.72em;">≈ $${fmt(usd, 2)}</small>`;
    };

    const defRate = () => parseFloat(localStorage.getItem('iqd_rate')) || 1480;

    // ============================================================
    //  LOAD — fetches entries with payment totals and re-renders
    // ============================================================
    const load = async (mod) => {
        activeMod = mod;
        try {
            const res = await api({ action: 'get_mat_entries_finance', table: mod });
            if (res.error) { showToast(res.error, 'error'); return; }
            state[mod].entries = res.entries || [];
            renderStats(mod);
            renderTable(mod);
        } catch (e) {
            console.error('MaterialFinance.load', e);
        }
    };

    // ============================================================
    //  STATS — Total Cost | Total Paid | Balance Due
    // ============================================================
    const renderStats = (mod) => {
        const companyFilter = state[mod].activeCompanyFilter;
        const entries = state[mod].entries.filter(e =>
            !companyFilter || (e.name || '').trim() === companyFilter.trim()
        );
        const rate = defRate();
        const totIqd = entries.reduce((s, e) => s + parseFloat(e.total_iqd || 0), 0);
        const paidIqd = entries.reduce((s, e) => s + parseFloat(e.paid_iqd || 0), 0);
        const balIqd = entries.reduce((s, e) => s + parseFloat(e.balance_iqd || 0), 0);

        const s = id => document.getElementById(id);
        const totUsd = rate > 0 ? totIqd / rate : 0;
        const paidUsd = rate > 0 ? paidIqd / rate : 0;
        const balUsd = rate > 0 ? balIqd / rate : 0;

        if (s(`${mod}-fin-stat-total`))
            s(`${mod}-fin-stat-total`).innerHTML = `${fmt(totIqd, 0)} IQD<br><small style="color:var(--text-secondary);font-size:.8em;">≈ $${fmt(totUsd, 2)}</small>`;
        if (s(`${mod}-fin-stat-paid`))
            s(`${mod}-fin-stat-paid`).innerHTML = `${fmt(paidIqd, 0)} IQD<br><small style="color:var(--text-secondary);font-size:.8em;">≈ $${fmt(paidUsd, 2)}</small>`;
        if (s(`${mod}-fin-stat-balance`))
            s(`${mod}-fin-stat-balance`).innerHTML = `${fmt(balIqd, 0)} IQD<br><small style="color:var(--text-secondary);font-size:.8em;">≈ $${fmt(balUsd, 2)}</small>`;
    };

    // ============================================================
    //  TABLE — entries with paid / balance columns
    // ============================================================
    const _renderCompanyBanner = (mod) => {
        const filter = state[mod].activeCompanyFilter;
        const bannerId = `${mod}-company-filter-banner`;
        let banner = document.getElementById(bannerId);

        if (!filter) {
            if (banner) banner.remove();
            return;
        }

        if (!banner) {
            const financialView = document.getElementById(`${mod}-financial`);
            if (!financialView) return;
            banner = document.createElement('div');
            banner.id = bannerId;
            financialView.insertBefore(banner, financialView.firstChild);
        }

        banner.style.cssText = 'display:flex;align-items:center;gap:.75rem;margin-bottom:1rem;padding:.65rem 1rem;border-radius:10px;background:rgba(79,142,247,.1);border:1px solid rgba(79,142,247,.3);font-size:.88rem;flex-wrap:wrap;';
        banner.innerHTML = `
            <i class="fa-solid fa-building" style="color:#4f8ef7;flex-shrink:0;"></i>
            <span>Supplier: <strong style="color:#4f8ef7;">${filter}</strong></span>
            <span style="color:var(--text-secondary);font-size:.8rem;">— New entries added here will be linked to this supplier only</span>
            <button class="btn btn-secondary btn-sm" onclick="MaterialFinance.clearCompanyFilter('${mod}')" style="margin-inline-start:auto;white-space:nowrap;">
                <i class="fa-solid fa-arrow-left"></i> Back to Suppliers
            </button>`;
    };

    const renderTable = (mod) => {
        const tbody = document.getElementById(`${mod}-fin-tbody`);
        if (!tbody) return;

        const companyFilter = state[mod].activeCompanyFilter;
        const search = (document.getElementById(`${mod}-fin-search`)?.value || '').toLowerCase().trim();
        const dateFrom = document.getElementById(`${mod}-fin-date-from`)?.value || '';
        const dateTo = document.getElementById(`${mod}-fin-date-to`)?.value || '';

        _renderCompanyBanner(mod);

        const filtered = state[mod].entries.filter(e => {
            const ds = (e.entry_date || '').slice(0, 10);
            // Strict supplier filter — exact match on company field
            if (companyFilter && (e.name || '').trim() !== companyFilter.trim()) return false;
            if (dateFrom && ds < dateFrom) return false;
            if (dateTo && ds > dateTo) return false;
            if (search) {
                const txt = `${e.name} ${e.company} ${e.invoice} ${e.transporter_name} ${e.id}`.toLowerCase();
                if (!txt.includes(search)) return false;
            }
            return true;
        });

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';

        // Show/hide Pay All button and Actions column header based on role
        const payAllBtn = document.querySelector(`[onclick="MaterialFinance.openPayAll('${mod}')"]`);
        if (payAllBtn) payAllBtn.style.display = canEdit ? '' : 'none';
        const table = tbody.closest('table');
        const actionsTh = table?.querySelector('thead th:last-child');
        if (actionsTh) actionsTh.style.display = canEdit ? '' : 'none';

        if (!filtered.length) {
            tbody.innerHTML = `<tr><td colspan="${canEdit ? 9 : 8}" style="text-align:center;padding:2rem;color:var(--text-secondary);">${canEdit ? t('no_entries') : 'No data here.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(e => {
            const exRate = parseFloat(e.exchange_rate) || 1480;
            const totIqd = parseFloat(e.total_iqd || 0);
            const totUsd = parseFloat(e.total_usd || totIqd / exRate);
            const paidIqd = parseFloat(e.paid_iqd || 0);
            const paidUsd = parseFloat(e.paid_usd || paidIqd / exRate);
            const balIqd = parseFloat(e.balance_iqd || 0);
            const balUsd = parseFloat(e.balance_usd || balIqd / exRate);

            const isPaid = balIqd <= 0.01;
            const badgeStyle = isPaid
                ? 'background:rgba(34,197,94,.15);color:#22c55e;border:1px solid rgba(34,197,94,.3);'
                : 'background:rgba(239,68,68,.12);color:#ef4444;border:1px solid rgba(239,68,68,.3);';
            const badgeText = isPaid ? t('paid') : t('unpaid');

            const actionsTd = canEdit
                ? `<td style="text-align:right;white-space:nowrap;">
                        <button class="btn btn-primary btn-sm" onclick="MaterialFinance.openPayments('${mod}','${e.id}')"
                            style="background:#22c55e;border-color:#22c55e;white-space:nowrap;">
                            <i class="fa-solid fa-money-bill-wave"></i> ${t('pay_btn')}
                        </button>
                   </td>`
                : '';

            return `<tr>
                <td>${e.entry_date || '—'}</td>
                <td><strong>${e.name || '—'}</strong><br><small style="color:var(--text-secondary);">${e.invoice || ''}</small></td>
                <td>${e.company || '—'}</td>
                <td>${e.location || '—'}</td>
                <td>${fmt(parseFloat(e.quantity || 0), 2)} t<br><small style="color:var(--text-secondary);">@${fmt(parseFloat(e.price || 0), 2)} ${e.currency || 'USD'}</small></td>
                <td>${fmt(totIqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(totUsd, 2)}</small></td>
                <td style="color:#22c55e;">${fmt(paidIqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(paidUsd, 2)}</small></td>
                <td>
                    <span style="display:inline-block;font-size:.7rem;font-weight:700;padding:.15rem .5rem;border-radius:99px;${badgeStyle}">${badgeText}</span>
                    <div style="font-size:.78rem;color:var(--text-secondary);margin-top:.2rem;">${fmt(balIqd, 0)} IQD<br>≈ $${fmt(balUsd, 2)}</div>
                </td>
                ${actionsTd}
            </tr>`;
        }).join('');
    };

    // ============================================================
    //  OPEN PAYMENTS VIEW for a specific entry
    // ============================================================
    const openPayments = async (mod, entryId) => {
        const entry = state[mod].entries.find(e => e.id === entryId);
        if (!entry) return;

        activeMod = mod;
        state[mod].activeEntryId = entryId;
        state[mod].editingPaymentId = null;

        // Populate header
        const titleEl = document.getElementById('mat-pay-title');
        if (titleEl) titleEl.textContent = `${entry.name} — ${entry.entry_date}`;

        const infoEl = document.getElementById('mat-pay-entry-info');
        if (infoEl)
            infoEl.innerHTML = `Invoice: <strong>${entry.invoice || '—'}</strong> &nbsp;|&nbsp; Company: <strong>${entry.company || '—'}</strong> &nbsp;|&nbsp; Location: <strong>${entry.location || '—'}</strong>`;

        // Populate summary boxes
        _updatePaySummary(entry);

        // Default payment date = today
        const pdEl = document.getElementById('mat-pay-date');
        if (pdEl && !pdEl.value) pdEl.value = new Date().toISOString().slice(0, 10);

        // Reset form fields
        _resetPayForm(mod);

        // Show payments view
        if (typeof showView === 'function') showView('mat-payments-view');

        // Hide payment form for viewers
        const canEditView = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const matPayFormCard = document.getElementById('mat-pay-form-card');
        if (matPayFormCard) matPayFormCard.style.display = canEditView ? '' : 'none';

        await loadPayments(mod, entryId);
    };

    const _updatePaySummary = (entry) => {
        const exRate = parseFloat(entry.exchange_rate) || defRate();
        const totIqd = parseFloat(entry.total_iqd || 0);
        const paidIqd = parseFloat(entry.paid_iqd || 0);
        const balIqd = totIqd - paidIqd;

        const s = id => document.getElementById(id);
        if (s('mat-pay-total')) s('mat-pay-total').innerHTML = dualIqd(totIqd, exRate);
        if (s('mat-pay-paid')) s('mat-pay-paid').innerHTML = dualIqd(paidIqd, exRate);
        if (s('mat-pay-balance')) s('mat-pay-balance').innerHTML = dualIqd(balIqd, exRate);
    };

    // ============================================================
    //  LOAD + RENDER PAYMENTS TABLE
    // ============================================================
    const loadPayments = async (mod, entryId) => {
        try {
            const res = await api({ action: 'get_mat_payments', table: mod, entry_id: entryId });
            if (res.error) { showToast(res.error, 'error'); return; }
            state[mod].activePayments = res.payments || [];
            renderPaymentsTable(mod);
        } catch (e) {
            console.error('MaterialFinance.loadPayments', e);
        }
    };

    const renderPaymentsTable = (mod) => {
        const payments = state[mod].activePayments;
        const tbody = document.getElementById('mat-pay-tbody');
        if (!tbody) return;

        const canEditPay = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        if (!payments.length) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--text-secondary);">${canEditPay ? t('no_payments') : 'No data here.'}</td></tr>`;
            return;
        }

        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';

        tbody.innerHTML = payments.map(p => {
            const exRate = parseFloat(p.exchange_rate) || defRate();
            const amtRaw = parseFloat(p.amount || 0);
            const amtIqd = p.currency === 'IQD' ? amtRaw : amtRaw * exRate;
            const amtUsd = p.currency === 'USD' ? amtRaw : amtIqd / exRate;

            const actions = canEdit
                ? `<button class="btn btn-secondary btn-sm" title="Edit" onclick="MaterialFinance.editPayment('${mod}','${p.id}')">
                       <i class="fa-solid fa-pen"></i>
                   </button>
                   <button class="btn btn-secondary btn-sm" title="Delete" onclick="MaterialFinance.deletePayment('${mod}','${p.id}')"
                       style="margin-left:.3rem;color:#ef4444;border-color:rgba(239,68,68,.3);">
                       <i class="fa-solid fa-trash"></i>
                   </button>`
                : '—';

            return `<tr>
                <td>${p.payment_date || '—'}</td>
                <td>${fmt(amtRaw, 2)} ${p.currency}</td>
                <td>${fmt(amtIqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(amtUsd, 2)}</small></td>
                <td>${p.invoice || '—'}</td>
                <td>${p.note || '—'}</td>
                <td style="text-align:right;white-space:nowrap;">${actions}</td>
            </tr>`;
        }).join('');
    };

    // ============================================================
    //  SAVE / UPDATE PAYMENT
    // ============================================================
    const savePayment = async () => {
        const mod = activeMod;
        const entryId = state[mod].activeEntryId;
        const editingId = state[mod].editingPaymentId;

        const date = document.getElementById('mat-pay-date')?.value || '';
        const amount = parseFloat(document.getElementById('mat-pay-amount')?.value || 0);
        const cur = document.getElementById('mat-pay-currency')?.value || 'IQD';
        const exRate = parseFloat(document.getElementById('mat-pay-exchange-rate')?.value || defRate());
        const inv = document.getElementById('mat-pay-invoice')?.value || '';
        const note = document.getElementById('mat-pay-note')?.value || '';

        if (!date || !amount) {
            showToast(t('date_amount_required') || 'Date and amount are required', 'error');
            return;
        }

        const body = { entry_id: entryId, date, amount, currency: cur, exchange_rate: exRate, invoice: inv, note };
        if (editingId) body.id = editingId;

        const action = editingId ? 'update_mat_payment' : 'save_mat_payment';
        const res = await api({ action, table: mod }, body);

        if (res.error) { showToast(res.error, 'error'); return; }

        _resetPayForm(mod);
        showToast(editingId ? t('payment_updated') : t('payment_saved'), 'success');

        // Refresh data
        await load(mod);

        // Re-update summary with fresh data
        const freshEntry = state[mod].entries.find(e => e.id === entryId);
        if (freshEntry) _updatePaySummary(mod, freshEntry);

        await loadPayments(mod, entryId);
    };

    // ============================================================
    //  EDIT / CANCEL EDIT PAYMENT
    // ============================================================
    const editPayment = (mod, payId) => {
        const p = state[mod].activePayments.find(p => p.id === payId);
        if (!p) return;

        state[mod].editingPaymentId = payId;

        document.getElementById('mat-pay-date').value = p.payment_date || '';
        document.getElementById('mat-pay-amount').value = p.amount;
        document.getElementById('mat-pay-currency').value = p.currency || 'IQD';
        document.getElementById('mat-pay-exchange-rate').value = p.exchange_rate || '';
        document.getElementById('mat-pay-invoice').value = p.invoice || '';
        document.getElementById('mat-pay-note').value = p.note || '';

        const saveBtn = document.getElementById('mat-pay-save-btn');
        if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Payment';

        const cancelBtn = document.getElementById('mat-pay-cancel-edit-btn');
        if (cancelBtn) cancelBtn.style.display = '';

        window.scrollTo(0, 0);
    };

    const cancelEditPayment = () => {
        const mod = activeMod;
        if (!mod) return;
        state[mod].editingPaymentId = null;
        _resetPayForm(mod);
    };

    const _resetPayForm = (mod) => {
        if (mod) state[mod].editingPaymentId = null;

        const today = new Date().toISOString().slice(0, 10);
        const pd = document.getElementById('mat-pay-date');
        if (pd) pd.value = today;

        ['mat-pay-amount', 'mat-pay-exchange-rate', 'mat-pay-invoice', 'mat-pay-note'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });

        const cur = document.getElementById('mat-pay-currency');
        if (cur) cur.value = 'IQD';

        const saveBtn = document.getElementById('mat-pay-save-btn');
        if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Payment';

        const cancelBtn = document.getElementById('mat-pay-cancel-edit-btn');
        if (cancelBtn) cancelBtn.style.display = 'none';
    };

    // ============================================================
    //  DELETE PAYMENT
    // ============================================================
    const deletePayment = (mod, payId) => {
        if (typeof showConfirmDialog === 'function') {
            showConfirmDialog(t('delete_payment') || 'Delete this payment?', async () => {
                await _doDeletePayment(mod, payId);
            });
        } else if (confirm('Delete this payment?')) {
            _doDeletePayment(mod, payId);
        }
    };

    const _doDeletePayment = async (mod, payId) => {
        const res = await api({ action: 'delete_mat_payment', table: mod, id: payId });
        if (res.error) { showToast(res.error, 'error'); return; }
        showToast(t('payment_deleted'), 'success');
        await load(mod);
        const entry = state[mod].entries.find(e => e.id === state[mod].activeEntryId);
        if (entry) _updatePaySummary(entry);
        await loadPayments(mod, state[mod].activeEntryId);
    };

    // ============================================================
    //  PAYMENT HISTORY REPORT — all payments for a module
    // ============================================================
    let _phPayments = [];   // cached payment history for active module

    const openPaymentHistory = async (mod) => {
        activeMod = mod;
        _phPayments = [];

        const titleEl = document.getElementById('mph-module-title');
        const modKeys = { transport: 'general_transport', additives: 'additives', cemet: 'cemet', stone: 'crushed_stone' };
        if (titleEl) titleEl.textContent = t(modKeys[mod] || mod);

        // Reset filters
        ['mph-search', 'mph-date-from', 'mph-date-to'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });

        if (typeof showView === 'function') showView('mat-payment-history-view');
        if (typeof updateSidebarNav === 'function') updateSidebarNav(`${mod}-module`);

        try {
            const res = await api({ action: 'get_mat_all_payments', table: mod });
            if (res.error) { showToast(res.error, 'error'); return; }
            _phPayments = res.payments || [];
            renderPaymentHistory();
        } catch (e) {
            console.error('MaterialFinance.openPaymentHistory', e);
        }
    };

    const renderPaymentHistory = () => {
        const tbody = document.getElementById('mph-tbody');
        if (!tbody) return;

        const search = (document.getElementById('mph-search')?.value || '').toLowerCase().trim();
        const dateFrom = document.getElementById('mph-date-from')?.value || '';
        const dateTo = document.getElementById('mph-date-to')?.value || '';
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';

        const filtered = _phPayments.filter(p => {
            const ds = (p.payment_date || '').slice(0, 10);
            if (dateFrom && ds < dateFrom) return false;
            if (dateTo && ds > dateTo) return false;
            if (search) {
                const txt = `${p.name} ${p.company} ${p.pay_invoice} ${p.entry_invoice} ${p.pay_note} ${p.location}`.toLowerCase();
                if (!txt.includes(search)) return false;
            }
            return true;
        });

        // Stats
        const totalIqd = filtered.reduce((s, p) => s + parseFloat(p.amount_iqd || 0), 0);
        const rate = defRate();
        const countEl = document.getElementById('mph-stat-count');
        const totalEl = document.getElementById('mph-stat-total');
        const latestEl = document.getElementById('mph-stat-latest');
        if (countEl) countEl.textContent = filtered.length;
        if (totalEl) totalEl.innerHTML = `${fmt(totalIqd, 0)} IQD<br><small style="color:var(--text-secondary);font-size:.8em;">≈ $${fmt(totalIqd / rate, 2)}</small>`;
        if (latestEl) latestEl.textContent = filtered.length ? filtered[0].payment_date : '—';

        if (!filtered.length) {
            tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:2rem;color:var(--text-secondary);">${t('no_payments_found')}</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(p => {
            const amtRaw = parseFloat(p.amount || 0);
            const amtIqd = parseFloat(p.amount_iqd || 0);
            const amtUsd = parseFloat(p.amount_usd || 0);
            const qty = parseFloat(p.quantity || 0);
            const price = parseFloat(p.price || 0);

            const delBtn = canEdit
                ? `<button class="btn btn-secondary btn-sm" title="Delete" onclick="MaterialFinance.deletePaymentFromHistory('${p.id}')"
                       style="color:#ef4444;border-color:rgba(239,68,68,.3);">
                       <i class="fa-solid fa-trash"></i>
                   </button>`
                : '—';

            return `<tr>
                <td><strong>${p.payment_date || '—'}</strong></td>
                <td><strong>${p.name || '—'}</strong><br><small style="color:var(--text-secondary);">${p.entry_invoice || ''}</small></td>
                <td>${p.company || '—'}</td>
                <td>${p.location || '—'}</td>
                <td>${qty ? fmt(qty, 2) + ' t' : '—'}<br><small style="color:var(--text-secondary);">@${price ? fmt(price, 2) : '—'} ${p.entry_currency || ''}</small></td>
                <td><strong>${fmt(amtRaw, 2)} ${p.currency}</strong></td>
                <td style="color:#22c55e;">${fmt(amtIqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(amtUsd, 2)}</small></td>
                <td>${p.pay_invoice || '—'}</td>
                <td>${p.pay_note || '—'}</td>
                <td style="text-align:right;white-space:nowrap;">${delBtn}</td>
            </tr>`;
        }).join('');
    };

    const deletePaymentFromHistory = (payId) => {
        const mod = activeMod;
        if (!mod || !payId) return;

        const doDelete = async () => {
            const res = await api({ action: 'delete_mat_payment', table: mod, id: payId });
            if (res.error) { showToast(res.error, 'error'); return; }
            _phPayments = _phPayments.filter(p => String(p.id) !== String(payId));
            renderPaymentHistory();
            showToast(t('payment_deleted'), 'success');
        };

        if (typeof showConfirmDialog === 'function') {
            showConfirmDialog(t('delete_payment') || 'Delete this payment?', doDelete);
        } else if (confirm('Delete this payment?')) {
            doDelete();
        }
    };

    const backFromPaymentHistory = () => {
        const mod = activeMod;
        if (!mod) return;
        if (typeof showView === 'function') showView(`${mod}-module`);
        if (typeof updateSidebarNav === 'function') updateSidebarNav(`${mod}-module`);
        if (typeof activateModuleTab === 'function') activateModuleTab(mod, `${mod}-financial`);
    };

    const printPaymentHistory = (lang) => {
        if (!lang) { showLangPickerDialog(l => printPaymentHistory(l)); return; }

        const mod = activeMod;
        const rate = defRate();

        const search = (document.getElementById('mph-search')?.value || '').toLowerCase().trim();
        const dateFrom = document.getElementById('mph-date-from')?.value || '';
        const dateTo = document.getElementById('mph-date-to')?.value || '';

        const filtered = _phPayments.filter(p => {
            const ds = (p.payment_date || '').slice(0, 10);
            if (dateFrom && ds < dateFrom) return false;
            if (dateTo && ds > dateTo) return false;
            if (search) {
                const txt = `${p.name} ${p.company} ${p.pay_invoice} ${p.pay_note}`.toLowerCase();
                if (!txt.includes(search)) return false;
            }
            return true;
        });

        const totalIqd = filtered.reduce((s, p) => s + parseFloat(p.amount_iqd || 0), 0);
        const totalUsd = rate > 0 ? totalIqd / rate : 0;
        const issueDate = AutoI18n.tr(new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }), lang);
        const reportNo = 'RPT-' + Date.now().toString().slice(-6);
        const logoUrl = new URL('../assets/img/logo.jpg', window.location.href).href;

        const isAr = lang === 'ar';
        const isKu = lang === 'ku';
        const isRtl = isAr || isKu;
        const dir = isRtl ? 'rtl' : 'ltr';

        const modLabels = {
            transport: { en: 'Sand', ar: 'الرمل', ku: 'خۆڵ' },
            additives: { en: 'Additives', ar: 'المضافات', ku: 'زیادەکان' },
            cemet: { en: 'Cement', ar: 'الإسمنت', ku: 'سمنت' },
            stone: { en: 'Crushed Stone', ar: 'الحجر المكسر', ku: 'بەردی شکاو' },
        };
        const modLabel = (modLabels[mod] || {})[lang] || (modLabels[mod] || {}).en || mod;

        const L = isAr ? {
            title: 'تقرير المدفوعات', company: 'شركة نون', sub: 'خرسانة جاهزة',
            module: 'الوحدة:', reportNo: 'رقم التقرير:', dateLabel: 'التاريخ:',
            rate: 'سعر الصرف:', rateVal: '1 دولار =', iqd: 'دينار',
            colDate: 'تاريخ الدفع', colName: 'اسم الإدخال', colCompany: 'الشركة',
            colLocation: 'الموقع', colAmount: 'المبلغ', colIqd: 'بالدينار', colInvoice: 'الفاتورة', colNote: 'ملاحظة',
            noEntries: 'لا توجد سجلات دفع.',
            totalPaid: 'إجمالي المدفوع', equiv: 'ما يعادله (دينار)', totalLabel: 'المجموع الكلي',
            payments: 'دفعة', genBy: 'أنشئ بواسطة', sysName: 'نظام إدارة لوجستكس برو',
        } : isKu ? {
            title: 'ڕاپۆرتی پارەدان', company: 'کۆمپانیای نون', sub: 'بێتۆنی ئامادە',
            module: 'مۆدیوڵ:', reportNo: 'ژمارەی ڕاپۆرت:', dateLabel: 'بەروار:',
            rate: 'نرخی گۆڕین:', rateVal: '1 دۆلار =', iqd: 'دینار',
            colDate: 'بەرواری پارەدان', colName: 'ناوی تۆمار', colCompany: 'کۆمپانیا',
            colLocation: 'شوێن', colAmount: 'بڕی پارە', colIqd: 'بە دینار', colInvoice: 'پسوڵە', colNote: 'تێبینی',
            noEntries: 'هیچ تۆمارێکی پارەدان نەدۆزرایەوە.',
            totalPaid: 'کۆی پارەدراو', equiv: 'بەرامی (دینار)', totalLabel: 'کۆی گشتی',
            payments: 'پارەدان', genBy: 'دروستکراوە لەلایەن', sysName: 'سیستەمی بەڕێوەبردنی لۆجیستیکس پرۆ',
        } : {
            title: 'Payment Report', company: 'NUN Company', sub: 'Ready Mix Concrete',
            module: 'Module:', reportNo: 'Report No:', dateLabel: 'Date:',
            rate: 'Rate:', rateVal: '1 USD =', iqd: 'IQD',
            colDate: 'Payment Date', colName: 'Entry Name', colCompany: 'Company',
            colLocation: 'Location', colAmount: 'Amount', colIqd: 'In IQD', colInvoice: 'Invoice', colNote: 'Note',
            noEntries: 'No payment records found.',
            totalPaid: 'Total Paid', equiv: 'Equivalent (IQD)', totalLabel: 'TOTAL',
            payments: 'Payments', genBy: 'Generated by', sysName: 'LogisticsPro Management System',
        };

        const rows = filtered.map((p, i) => {
            const amtRaw = parseFloat(p.amount || 0);
            const amtIqd = parseFloat(p.amount_iqd || 0);
            const amtUsd = parseFloat(p.amount_usd || 0);
            const bg = i % 2 === 0 ? '#fff' : '#f7f9ff';
            return `<tr style="background:${bg}">
                <td>${p.payment_date || '—'}</td>
                <td><strong>${p.name || '—'}</strong><br><small style="color:#888">${p.entry_invoice || ''}</small></td>
                <td>${p.company || '—'}</td>
                <td>${p.location || '—'}</td>
                <td style="font-weight:700;color:#1a3a8f">${fmt(amtRaw, 2)} ${p.currency}</td>
                <td style="color:#15803d">${fmt(amtIqd, 0)} IQD<br><small style="color:#888">≈ $${fmt(amtUsd, 2)}</small></td>
                <td>${p.pay_invoice || '—'}</td>
                <td style="color:#666;font-size:11px">${p.pay_note || '—'}</td>
            </tr>`;
        }).join('');

        const html = `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head>
        <meta charset="UTF-8">
        <title>${L.title} — ${modLabel}</title>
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
        .inv-title{font-size:46px;font-weight:900;color:#1a2540;letter-spacing:-2px;text-transform:uppercase;line-height:1}
        .inv-subtitle{font-size:13px;color:#4a5d75;margin-top:6px;font-weight:600;letter-spacing:.04em}
        .co-block{text-align:right}
        .co-logo{width:76px;height:auto;margin:0 0 8px auto;display:block;border-radius:8px}
        .co-name{font-size:15px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
        .co-sub{font-size:10px;color:#7a91b0;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}
        .inv-meta{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px;gap:24px}
        .label-sm{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:6px}
        .pills{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
        .pill{background:#f0f4ff;border:1px solid #d0d9f0;border-radius:999px;padding:3px 12px;font-size:10px;font-weight:700;color:#1a3a8f}
        .inv-numbers{text-align:right;font-size:12.5px;color:#4a5d75;line-height:1.9}
        .inv-numbers strong{color:#1a2540;font-weight:700}
        table{width:100%;border-collapse:collapse;margin-bottom:12px}
        thead tr{background:#1a3a8f;color:#fff}
        thead th{padding:10px 13px;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.1em}
        tbody td{padding:9px 13px;border-bottom:1px solid #edf1f8;font-size:11.5px;color:#2d3a5e;vertical-align:top}
        tbody td small{font-size:10px;color:#999;display:block}
        .tot-wrap{display:flex;justify-content:flex-end;margin-bottom:32px}
        .tot-box{min-width:280px}
        .tot-row{display:flex;justify-content:space-between;padding:6px 14px;font-size:12.5px;color:#4a5d75}
        .tot-row.sub{background:#f0f4ff;border-radius:4px;font-weight:600;color:#1a2540}
        .tot-row.grand{background:#1a3a8f;color:#fff;padding:11px 14px;border-radius:8px;font-weight:700;font-size:14px;margin-top:6px}
        .inv-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:22px;margin-top:8px}
        .notes-text{font-size:11px;color:#7a91b0;max-width:300px;line-height:1.6}
        [dir="rtl"] .co-block{text-align:left} [dir="rtl"] .co-logo{margin:0 0 8px 0}
        [dir="rtl"] .inv-numbers{text-align:left} [dir="rtl"] .notes-text{text-align:left}
        [dir="rtl"] .inv-title{letter-spacing:0}
        @media print{@page{margin:0;size:A4}body,thead tr,.g{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
        </style>${AutoI18n.docHead(lang)}</head><body>
        <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
        <div class="g g5"></div><div class="g g6"></div><div class="g g7"></div><div class="g g8"></div>
        <div class="page">
            <div class="inv-top">
                <div>
                    <div class="inv-title">${L.title}</div>
                    <div class="inv-subtitle">${L.module} ${modLabel}</div>
                </div>
                <div class="co-block">
                    <img src="${logoUrl}" class="co-logo" alt="Logo">
                    <div class="co-name">${L.company}</div>
                    <div class="co-sub">${L.sub}</div>
                </div>
            </div>
            <div class="inv-meta">
                <div>
                    <div class="label-sm">${L.module}</div>
                    <div style="font-size:18px;font-weight:800;color:#1a2540;text-transform:uppercase">${modLabel}</div>
                    ${dateFrom || dateTo ? `<div style="font-size:12px;color:#4a5d75;margin-top:4px">${dateFrom || '…'} — ${dateTo || '…'}</div>` : ''}
                    <div class="pills">
                        <span class="pill">💳 ${filtered.length} ${L.payments}</span>
                        <span class="pill">💰 ${fmt(totalIqd, 0)} IQD</span>
                        <span class="pill">$ ${fmt(totalUsd, 2)} USD</span>
                    </div>
                </div>
                <div class="inv-numbers">
                    <strong>${L.reportNo}</strong> ${reportNo}<br>
                    <strong>${L.dateLabel}</strong> ${issueDate}<br>
                    <strong>${L.rate}</strong> ${L.rateVal} ${rate.toLocaleString()} ${L.iqd}
                </div>
            </div>
            <table>
                <thead><tr>
                    <th>${L.colDate}</th>
                    <th>${L.colName}</th>
                    <th>${L.colCompany}</th>
                    <th>${L.colLocation}</th>
                    <th>${L.colAmount}</th>
                    <th>${L.colIqd}</th>
                    <th>${L.colInvoice}</th>
                    <th>${L.colNote}</th>
                </tr></thead>
                <tbody>${rows || `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#999">${L.noEntries}</td></tr>`}</tbody>
            </table>
            <div class="tot-wrap"><div class="tot-box">
                <div class="tot-row sub"><span>${L.totalPaid} (IQD)</span><span>${fmt(totalIqd, 0)} IQD</span></div>
                <div class="tot-row"><span>${L.equiv}</span><span>${fmt(totalIqd, 0)} IQD</span></div>
                <div class="tot-row grand"><span>${L.totalLabel}</span><span>$ ${fmt(totalUsd, 2)}</span></div>
            </div></div>
            <div class="inv-footer">
                <div>
                    <div class="label-sm">${L.genBy}</div>
                    <div style="font-size:12px;color:#4a5d75">${L.sysName}<br><strong style="color:#1a3a8f">${issueDate}</strong></div>
                </div>
                <div>
                    <div class="notes-text">${filtered.length} ${L.payments} · ${fmt(totalIqd, 0)} IQD · $ ${fmt(totalUsd, 2)}</div>
                </div>
            </div>
        </div>
        <script>setTimeout(() => window.print(), 700);<\/script>
        </body></html>`;

        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    // ============================================================
    //  PRINT FINANCIAL ANALYSIS — premium printable report
    // ============================================================
    const printFinancialAnalysis = (mod, lang) => {
        if (!lang) { showLangPickerDialog(l => printFinancialAnalysis(mod, l)); return; }
        const entries = state[mod].entries;
        const rate = defRate();

        const search = (document.getElementById(`${mod}-fin-search`)?.value || '').toLowerCase().trim();
        const dateFrom = document.getElementById(`${mod}-fin-date-from`)?.value || '';
        const dateTo = document.getElementById(`${mod}-fin-date-to`)?.value || '';

        const filtered = entries.filter(e => {
            const ds = (e.entry_date || '').slice(0, 10);
            if (dateFrom && ds < dateFrom) return false;
            if (dateTo && ds > dateTo) return false;
            if (search) {
                const txt = `${e.name} ${e.company} ${e.invoice} ${e.transporter_name} ${e.id}`.toLowerCase();
                if (!txt.includes(search)) return false;
            }
            return true;
        });

        const totIqd = filtered.reduce((s, e) => s + parseFloat(e.total_iqd || 0), 0);
        const paidIqd = filtered.reduce((s, e) => s + parseFloat(e.paid_iqd || 0), 0);
        const balIqd = filtered.reduce((s, e) => s + parseFloat(e.balance_iqd || 0), 0);
        const totUsd = rate > 0 ? totIqd / rate : 0;
        const paidUsd = rate > 0 ? paidIqd / rate : 0;
        const balUsd = rate > 0 ? balIqd / rate : 0;
        const progress = totIqd > 0 ? Math.round(paidIqd / totIqd * 100) : 0;
        const totalQty = filtered.reduce((s, e) => s + parseFloat(e.quantity || 0), 0);
        const paidCount = filtered.filter(e => parseFloat(e.balance_iqd || 0) <= 0.01).length;
        const unpaidCount = filtered.length - paidCount;

        const modLabels = {
            transport: 'Sand',
            additives: 'Additives',
            cemet: 'Cement',
            stone: 'Crushed Stone',
        };
        const modLabel = modLabels[mod] || mod;

        let periodLabel = 'Overall Report';
        if (dateFrom && dateTo) periodLabel = `${dateFrom} — ${dateTo}`;
        else if (dateFrom) periodLabel = `${dateFrom} ${tIn('report_onwards', lang)}`;
        else if (dateTo) periodLabel = `Up to ${dateTo}`;

        const issueDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
        const reportNo = 'FIN-' + Date.now().toString().slice(-6);
        const logoUrl = new URL('../assets/img/logo.jpg', window.location.href).href;

        const rows = filtered.map((e, i) => {
            const exRate = parseFloat(e.exchange_rate) || rate;
            const totE = parseFloat(e.total_iqd || 0);
            const paidE = parseFloat(e.paid_iqd || 0);
            const balE = parseFloat(e.balance_iqd || 0);
            const totUsdE = exRate > 0 ? totE / exRate : 0;
            const qty = parseFloat(e.quantity || 0);
            const price = parseFloat(e.price || 0);
            const isPaid = balE <= 0.01;

            const statusCell = isPaid
                ? `<td style="text-align:center"><span style="display:inline-block;background:#d1fae5;color:#065f46;border:1px solid #6ee7b7;border-radius:99px;padding:3px 10px;font-size:10px;font-weight:800;white-space:nowrap;">PAID</span></td>`
                : `<td style="text-align:center"><span style="display:inline-block;background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;border-radius:99px;padding:3px 10px;font-size:10px;font-weight:800;white-space:nowrap;">UNPAID</span><div style="font-size:10px;color:#ef4444;margin-top:2px;">${fmt(balE, 0)} IQD</div></td>`;

            const progressPct = totE > 0 ? Math.round(paidE / totE * 100) : 0;
            const progressBar = `<div style="height:4px;background:#e5e9f5;border-radius:2px;margin-top:4px;overflow:hidden;">
                <div style="height:100%;width:${progressPct}%;background:${isPaid ? '#10b981' : '#f59e0b'};border-radius:2px;"></div>
            </div>`;

            const bg = i % 2 === 0 ? '#ffffff' : '#f7f9ff';
            return `<tr style="background:${bg}">
                <td>${e.entry_date || '—'}</td>
                <td><strong style="color:#1a2540">${e.name || '—'}</strong><br><small style="color:#999">${e.invoice || ''}</small><br><small style="color:#aaa">${e.company || ''}</small></td>
                <td style="text-align:center">${fmt(qty, 2)} t<br><small style="color:#888">@ ${fmt(price, 2)} ${e.currency || 'USD'}</small></td>
                <td style="text-align:right"><strong>$${fmt(totUsdE, 2)}</strong><br><small style="color:#f59e0b">${fmt(totE, 0)} IQD</small></td>
                <td style="text-align:right;color:#15803d"><strong>${fmt(paidE, 0)} IQD</strong><br><small style="color:#888">$${fmt(exRate > 0 ? paidE / exRate : 0, 2)}</small></td>
                ${statusCell}
                <td style="min-width:90px">${progressBar}<div style="font-size:9px;color:#888;margin-top:2px;text-align:right">${progressPct}%</div></td>
            </tr>`;
        }).join('');

        const html = AutoI18n.translateDoc(`<!DOCTYPE html><html lang="en"><head>
        <meta charset="UTF-8">
        <title>Financial Analysis — ${modLabel}</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css">
        <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:'Inter',sans-serif;background:#fff;color:#1a2540;font-size:12.5px;line-height:1.5;position:relative;overflow-x:hidden}

        /* Geometric corners */
        .g{position:fixed;width:0;height:0;border-style:solid;z-index:0}
        .g1{top:0;left:0;border-width:160px 140px 0 0;border-color:#1a3a8f transparent transparent transparent}
        .g2{top:0;left:0;border-width:110px 90px 0 0;border-color:#c8d6f0 transparent transparent transparent}
        .g3{top:0;right:0;border-width:0 190px 140px 0;border-color:transparent #e0e8f8 transparent transparent}
        .g4{top:0;right:0;border-width:0 130px 100px 0;border-color:transparent #c8d6f0 transparent transparent}
        .g5{bottom:0;left:0;border-width:0 0 130px 160px;border-color:transparent transparent #1a3a8f transparent}
        .g6{bottom:0;left:0;border-width:0 0 80px 100px;border-color:transparent transparent #c8d6f0 transparent}
        .g7{bottom:0;right:0;border-width:0 120px 160px 0;border-color:transparent #1a3a8f transparent transparent}
        .g8{bottom:0;right:0;border-width:0 80px 100px 0;border-color:transparent #c8d6f0 transparent transparent}

        .page{position:relative;z-index:1;max-width:940px;margin:0 auto;padding:52px 48px}

        /* Header */
        .rpt-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px}
        .rpt-type{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.15em;color:#1a3a8f;margin-bottom:6px}
        .rpt-title{font-size:42px;font-weight:900;color:#1a2540;letter-spacing:-2px;text-transform:uppercase;line-height:1}
        .rpt-period{font-size:12px;font-weight:600;color:#4a5d75;margin-top:6px}
        .co-block{text-align:right}
        .co-logo{width:64px;height:64px;border-radius:14px;margin:0 0 8px auto;overflow:hidden}
        .co-logo img{width:100%;height:100%;object-fit:contain}
        .co-name{font-size:15px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
        .co-sub{font-size:10px;color:#7a91b0;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}

        /* Meta info strip */
        .meta-strip{display:flex;justify-content:space-between;align-items:center;background:#f0f4ff;border:1px solid #d8e2f7;border-radius:10px;padding:10px 18px;margin-bottom:24px;font-size:11px;color:#4a5d75}
        .meta-strip strong{color:#1a2540}

        /* KPI bar */
        .kpi-bar{display:grid;grid-template-columns:repeat(6,1fr);gap:0;border:1.5px solid #e5e9f5;border-radius:14px;overflow:hidden;margin-bottom:28px}
        .kpi{padding:14px 12px;text-align:center;border-right:1px solid #e5e9f5}
        .kpi:last-child{border-right:none}
        .kpi-label{font-size:7.5px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:#7a91b0;margin-bottom:4px}
        .kpi-value{font-size:15px;font-weight:900;color:#1a2540;letter-spacing:-.02em;line-height:1.1}
        .kpi-sub{font-size:9.5px;color:#7a91b0;margin-top:2px}
        .kpi-value.blue{color:#1a3a8f}.kpi-value.green{color:#10b981}.kpi-value.red{color:#ef4444}.kpi-value.orange{color:#f59e0b}

        /* Progress bar KPI */
        .kpi-progress-track{height:6px;background:#e5e9f5;border-radius:3px;margin-top:6px;overflow:hidden}
        .kpi-progress-fill{height:100%;border-radius:3px;background:linear-gradient(90deg,#10b981,#34d399)}

        /* Section divider */
        .section-hd{font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin:0 0 10px;padding-bottom:6px;border-bottom:1.5px solid #e5e9f5}

        /* Table */
        table{width:100%;border-collapse:collapse;margin-bottom:10px;font-size:11.5px}
        thead tr{background:#1a3a8f;color:#fff}
        thead th{padding:9px 10px;font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;white-space:nowrap;vertical-align:middle}
        tbody td{padding:8px 10px;border-bottom:1px solid #edf1f8;color:#2d3a5e;vertical-align:middle}
        tbody td strong{color:#1a2540}
        tbody td small{font-size:10px;color:#999;display:block;margin-top:1px}
        .totals-row td{background:#edf1fb;font-weight:700;color:#1a2540;font-size:11.5px}

        /* Totals box */
        .summary-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:20px 0 28px}
        .summary-box{border:1.5px solid #e5e9f5;border-radius:12px;overflow:hidden}
        .summary-box-head{background:#1a3a8f;color:#fff;padding:8px 14px;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.1em}
        .summary-row{display:flex;justify-content:space-between;padding:7px 14px;font-size:12px;border-bottom:1px solid #edf1f8}
        .summary-row:last-child{border-bottom:none}
        .summary-row.highlight{background:#f0f4ff;font-weight:700;color:#1a2540}
        .summary-row.grand{background:#1a3a8f;color:#fff;font-weight:700;font-size:13px;border-bottom:none}

        /* Status chips */
        .chip-paid{background:#d1fae5;color:#065f46;border:1px solid #6ee7b7;border-radius:99px;padding:3px 10px;font-size:10px;font-weight:800}
        .chip-unpaid{background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;border-radius:99px;padding:3px 10px;font-size:10px;font-weight:800}

        /* Footer */
        .rpt-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:20px;margin-top:8px}
        .label-sm{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:6px}
        .footer-note{font-size:11px;color:#7a91b0;max-width:340px;text-align:right;line-height:1.6}

        @media print{@page{margin:0;size:A4 landscape}body,thead tr,.g,.kpi-bar,.summary-box-head{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
        </style></head><body>
        <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
        <div class="g g5"></div><div class="g g6"></div><div class="g g7"></div><div class="g g8"></div>
        <div class="page">

            <!-- Header -->
            <div class="rpt-top">
                <div>
                    <div class="rpt-type">Financial Analysis Report</div>
                    <div class="rpt-title">${lang === 'en' ? 'Financial<br>Analysis' : 'Financial Analysis'}</div>
                    <div class="rpt-period">${modLabel} &nbsp;·&nbsp; ${periodLabel}</div>
                </div>
                <div class="co-block">
                    <div class="co-logo"><img src="${logoUrl}" alt="NUN"></div>
                    <div class="co-name">NUN Company</div>
                    <div class="co-sub">Ready Mix Concrete</div>
                </div>
            </div>

            <!-- Meta strip -->
            <div class="meta-strip">
                <span><strong>Report No:</strong> ${reportNo}</span>
                <span><strong>Generated:</strong> ${issueDate}</span>
                <span><strong>Rate:</strong> 1 USD = ${rate.toLocaleString()} IQD</span>
                <span><strong>Period:</strong> ${periodLabel}</span>
                <span><strong>Module:</strong> ${modLabel}</span>
            </div>

            <!-- KPI bar -->
            <div class="kpi-bar">
                <div class="kpi">
                    <div class="kpi-label">Total Entries</div>
                    <div class="kpi-value blue">${filtered.length}</div>
                    <div class="kpi-sub">records</div>
                </div>
                <div class="kpi">
                    <div class="kpi-label">Total Quantity</div>
                    <div class="kpi-value blue">${fmt(totalQty, 2)}</div>
                    <div class="kpi-sub">tons</div>
                </div>
                <div class="kpi">
                    <div class="kpi-label">Total Cost</div>
                    <div class="kpi-value blue">$${fmt(totUsd, 2)}</div>
                    <div class="kpi-sub">${fmt(totIqd, 0)} IQD</div>
                </div>
                <div class="kpi">
                    <div class="kpi-label">Total Paid</div>
                    <div class="kpi-value green">$${fmt(paidUsd, 2)}</div>
                    <div class="kpi-sub">${fmt(paidIqd, 0)} IQD</div>
                </div>
                <div class="kpi">
                    <div class="kpi-label">Balance Due</div>
                    <div class="kpi-value red">$${fmt(balUsd, 2)}</div>
                    <div class="kpi-sub">${fmt(balIqd, 0)} IQD</div>
                </div>
                <div class="kpi">
                    <div class="kpi-label">Progress</div>
                    <div class="kpi-value ${progress >= 100 ? 'green' : progress >= 50 ? 'orange' : 'red'}">${progress}%</div>
                    <div class="kpi-progress-track"><div class="kpi-progress-fill" style="width:${progress}%"></div></div>
                    <div class="kpi-sub">${paidCount} paid · ${unpaidCount} unpaid</div>
                </div>
            </div>

            <!-- Entries table -->
            <div class="section-hd">Payment Status by Entry</div>
            <table>
                <thead><tr>
                    <th>Date</th>
                    <th>Name / Invoice / Company</th>
                    <th style="text-align:center">Qty / Price</th>
                    <th style="text-align:right">Total Cost</th>
                    <th style="text-align:right">Paid (IQD)</th>
                    <th style="text-align:center">Status</th>
                    <th style="min-width:90px">Progress</th>
                </tr></thead>
                <tbody>
                    ${rows || `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#999">No entries found.</td></tr>`}
                    <tr class="totals-row">
                        <td colspan="2" style="text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#1a3a8f">Totals</td>
                        <td style="text-align:center">${fmt(totalQty, 2)} t</td>
                        <td style="text-align:right">$${fmt(totUsd, 2)}<br><small style="color:#f59e0b;font-size:10px">${fmt(totIqd, 0)} IQD</small></td>
                        <td style="text-align:right;color:#15803d">${fmt(paidIqd, 0)} IQD<br><small style="color:#888;font-size:10px">$${fmt(paidUsd, 2)}</small></td>
                        <td style="text-align:center"><span class="${progress >= 100 ? 'chip-paid' : 'chip-unpaid'}">${paidCount}/${filtered.length} paid</span></td>
                        <td></td>
                    </tr>
                </tbody>
            </table>

            <!-- Summary grid -->
            <div class="summary-grid">
                <div class="summary-box">
                    <div class="summary-box-head">Cost Summary (IQD)</div>
                    <div class="summary-row"><span>Total Cost</span><span>${fmt(totIqd, 0)} IQD</span></div>
                    <div class="summary-row highlight"><span>Total Paid</span><span style="color:#10b981">${fmt(paidIqd, 0)} IQD</span></div>
                    <div class="summary-row"><span>Balance Due</span><span style="color:#ef4444">${fmt(balIqd, 0)} IQD</span></div>
                    <div class="summary-row grand"><span>TOTAL (USD)</span><span>$${fmt(totUsd, 2)}</span></div>
                </div>
                <div class="summary-box">
                    <div class="summary-box-head">Payment Summary (USD)</div>
                    <div class="summary-row"><span>Total Cost</span><span>$${fmt(totUsd, 2)}</span></div>
                    <div class="summary-row highlight"><span>Total Paid</span><span style="color:#10b981">$${fmt(paidUsd, 2)}</span></div>
                    <div class="summary-row"><span>Balance Due</span><span style="color:#ef4444">$${fmt(balUsd, 2)}</span></div>
                    <div class="summary-row grand"><span>PROGRESS</span><span>${progress}% complete</span></div>
                </div>
            </div>

            <!-- Footer -->
            <div class="rpt-footer">
                <div>
                    <div class="label-sm">Generated by</div>
                    <div style="font-size:11px;color:#4a5d75">LogisticsPro Management System<br><strong style="color:#1a3a8f">${issueDate}</strong></div>
                </div>
                <div>
                    <div class="label-sm" style="text-align:right">Summary</div>
                    <div class="footer-note">
                        <strong style="color:#1a2540">${filtered.length} records</strong> ·
                        <strong>${fmt(totalQty, 2)} tons</strong> ·
                        Total: <strong>$${fmt(totUsd, 2)}</strong> ·
                        Paid: <strong style="color:#10b981">$${fmt(paidUsd, 2)}</strong> ·
                        Balance: <strong style="color:#ef4444">$${fmt(balUsd, 2)}</strong>
                    </div>
                </div>
            </div>

        </div>
        <script>setTimeout(() => window.print(), 700);<\/script>
        </body></html>`, lang);

        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    // ============================================================
    //  PAY ALL — enter an amount, distributed proportionally across unpaid entries
    // ============================================================
    const _monthLabel = (ym) => {
        const [y, m] = ym.split('-');
        return new Date(y, m - 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    };

    const _getPayAllUnpaid = (mod) => {
        const month = document.getElementById('pay-all-month')?.value || '';
        const companyFilter = state[mod].activeCompanyFilter;
        return state[mod].entries.filter(e => {
            if (parseFloat(e.balance_iqd || 0) <= 0.01) return false;
            if (companyFilter && (e.name || '').trim() !== companyFilter.trim()) return false;
            if (month && !(e.entry_date || '').startsWith(month)) return false;
            return true;
        });
    };

    const _updatePayAllSummary = (mod) => {
        const unpaid = _getPayAllUnpaid(mod);
        const totalBal = unpaid.reduce((s, e) => s + parseFloat(e.balance_iqd || 0), 0);
        const rate = defRate();
        const month = document.getElementById('pay-all-month')?.value || '';
        const monthStr = month ? ` <strong style="color:#eab308;">(${_monthLabel(month)})</strong>` : '';
        const summaryEl = document.getElementById('pay-all-summary');
        if (summaryEl)
            summaryEl.innerHTML =
                `${t('unpaid')} ${t('entries')}${monthStr}: <strong>${unpaid.length}</strong>
                 &nbsp;·&nbsp;
                 ${t('balance_due')}: <strong style="color:#ef4444;">${fmt(totalBal, 0)} IQD</strong>
                 <small> ≈ $${fmt(totalBal / rate, 2)}</small>`;
    };

    const openPayAll = (mod) => {
        activeMod = mod;

        // Build month options from entries
        const monthSel = document.getElementById('pay-all-month');
        if (monthSel) {
            const months = [...new Set(
                state[mod].entries.map(e => (e.entry_date || '').slice(0, 7)).filter(Boolean)
            )].sort().reverse();
            monthSel.innerHTML = `<option value="">— All Months —</option>` +
                months.map(m => `<option value="${m}">${_monthLabel(m)}</option>`).join('');
            // Default to latest month that has unpaid entries
            const latestUnpaidMonth = months.find(m =>
                state[mod].entries.some(e => (e.entry_date || '').startsWith(m) && parseFloat(e.balance_iqd || 0) > 0.01)
            );
            if (latestUnpaidMonth) monthSel.value = latestUnpaidMonth;
        }

        _updatePayAllSummary(mod);

        // Reset form
        const amtEl = document.getElementById('pay-all-amount');
        if (amtEl) amtEl.value = '';

        const dateEl = document.getElementById('pay-all-date');
        if (dateEl) dateEl.value = new Date().toISOString().slice(0, 10);

        const curEl = document.getElementById('pay-all-currency');
        if (curEl) curEl.value = 'IQD';

        ['pay-all-exchange-rate', 'pay-all-invoice', 'pay-all-note'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });

        const preview = document.getElementById('pay-all-preview');
        if (preview) preview.style.display = 'none';

        const backdrop = document.getElementById('pay-all-backdrop');
        if (backdrop) {
            backdrop.style.display = '';
            backdrop.classList.add('active');
            setTimeout(() => document.getElementById('pay-all-amount')?.focus(), 100);
        }
    };

    const onPayAllMonthChange = () => {
        const mod = activeMod;
        if (!mod) return;
        _updatePayAllSummary(mod);
        updatePayAllPreview();
    };

    const updatePayAllPreview = () => {
        const mod = activeMod;
        const amtRaw = parseFloat(document.getElementById('pay-all-amount')?.value || 0);
        const cur = document.getElementById('pay-all-currency')?.value || 'IQD';
        const exRate = parseFloat(document.getElementById('pay-all-exchange-rate')?.value || defRate());
        const previewEl = document.getElementById('pay-all-preview');
        const textEl = document.getElementById('pay-all-preview-text');
        if (!previewEl || !textEl || !mod) return;

        if (!amtRaw) { previewEl.style.display = 'none'; return; }

        const amtIqd = cur === 'IQD' ? amtRaw : amtRaw * exRate;
        const unpaid = _getPayAllUnpaid(mod);
        const totalBal = unpaid.reduce((s, e) => s + parseFloat(e.balance_iqd || 0), 0);

        if (!unpaid.length) { previewEl.style.display = 'none'; return; }

        if (amtIqd >= totalBal) {
            textEl.innerHTML = `<span style="color:#22c55e;font-weight:700;"><i class="fa-solid fa-circle-check"></i> ${t('covers_full_balance')}</span> — ${unpaid.length} ${t('unpaid')} ${t('entries')}`;
        } else {
            const pct = (amtIqd / totalBal * 100).toFixed(1);
            textEl.innerHTML = `<span style="color:#f59e0b;font-weight:700;"><i class="fa-solid fa-circle-half-stroke"></i> ${t('partial_payment_label')} (${pct}%)</span> — ${t('balance_due')}: <strong style="color:#ef4444;">${fmt(totalBal - amtIqd, 0)} IQD</strong>`;
        }

        previewEl.style.display = '';
    };

    const closePayAll = () => {
        const backdrop = document.getElementById('pay-all-backdrop');
        if (!backdrop) return;
        backdrop.classList.remove('active');
        setTimeout(() => { backdrop.style.display = 'none'; }, 300);
    };

    const confirmPayAll = async () => {
        const mod = activeMod;
        const amtRaw = parseFloat(document.getElementById('pay-all-amount')?.value || 0);
        const date = document.getElementById('pay-all-date')?.value || '';
        const cur = document.getElementById('pay-all-currency')?.value || 'IQD';
        const exRate = parseFloat(document.getElementById('pay-all-exchange-rate')?.value || defRate());
        const invoice = document.getElementById('pay-all-invoice')?.value || '';
        const note = document.getElementById('pay-all-note')?.value || '';
        const month = document.getElementById('pay-all-month')?.value || '';

        if (!amtRaw || amtRaw <= 0) { showToast(t('enter_payment_amount') || 'Please enter a payment amount', 'error'); return; }
        if (!date) { showToast(t('payment_date_required') || 'Payment date is required', 'error'); return; }

        const unpaid = _getPayAllUnpaid(mod);
        if (!unpaid.length) { showToast(t('no_unpaid_entries') || 'No unpaid entries to settle', 'error'); return; }

        const confirmBtn = document.getElementById('pay-all-confirm-btn');
        if (confirmBtn) { confirmBtn.disabled = true; confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing…'; }

        try {
            // If a specific month is selected, distribute proportionally per entry (front-side)
            // This allows month-scoped payments without changing the backend
            const totalBal = unpaid.reduce((s, e) => s + parseFloat(e.balance_iqd || 0), 0);
            const amtIqd = cur === 'IQD' ? amtRaw : amtRaw * exRate;
            const entryNote = note || (month ? `Month payment — ${_monthLabel(month)}` : 'Bulk payment');

            await Promise.all(unpaid.map(e => {
                const bal = parseFloat(e.balance_iqd || 0);
                const shareIqd = totalBal > 0 ? (bal / totalBal) * amtIqd : amtIqd / unpaid.length;
                const payAmt = cur === 'IQD' ? shareIqd : shareIqd / (exRate || defRate());
                return api({ action: 'save_mat_payment', table: mod }, {
                    entry_id: e.id, date, currency: cur, amount: payAmt.toFixed(4),
                    exchange_rate: exRate, invoice, note: entryNote,
                });
            }));

            if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerHTML = '<i class="fa-solid fa-check"></i> Confirm Payment'; }
            closePayAll();
            showToast(`${t('payment_saved')} — ${unpaid.length} ${t('entries')}`, 'success');
            await load(mod);
        } catch (err) {
            if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerHTML = '<i class="fa-solid fa-check"></i> Confirm Payment'; }
            showToast('Payment failed. Please try again.', 'error');
        }
    };

    // ============================================================
    //  PRINT INVOICE — single entry payment invoice
    // ============================================================
    const printInvoice = (lang) => {
        if (!lang) { showLangPickerDialog(l => printInvoice(l)); return; }

        const mod = activeMod;
        const entryId = state[mod]?.activeEntryId;
        const entry = state[mod]?.entries.find(e => e.id === entryId);
        const payments = state[mod]?.activePayments || [];
        if (!entry) return;

        const rate = parseFloat(entry.exchange_rate) || defRate();
        const totIqd = parseFloat(entry.total_iqd || 0);
        const paidIqd = parseFloat(entry.paid_iqd || 0);
        const balIqd = totIqd - paidIqd;
        const totUsd = rate > 0 ? totIqd / rate : 0;
        const paidUsd = rate > 0 ? paidIqd / rate : 0;
        const balUsd = rate > 0 ? balIqd / rate : 0;
        const isPaid = balIqd <= 0.01;

        const issueDate = AutoI18n.tr(new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }), lang);
        const invNo = 'INV-' + Date.now().toString().slice(-6);
        const logoUrl = new URL('../assets/img/logo.jpg', window.location.href).href;

        const isAr = lang === 'ar';
        const isKu = lang === 'ku';
        const isRtl = isAr || isKu;
        const dir = isRtl ? 'rtl' : 'ltr';

        const modLabels = {
            transport: { en: 'Sand', ar: 'الرمل', ku: 'خۆڵ' },
            additives: { en: 'Additives', ar: 'المضافات', ku: 'زیادەکان' },
            cemet: { en: 'Cement', ar: 'الإسمنت', ku: 'سمنت' },
            stone: { en: 'Crushed Stone', ar: 'الحجر المكسر', ku: 'بەردی شکاو' },
        };
        const modLabel = (modLabels[mod] || {})[lang] || (modLabels[mod] || {}).en || mod;

        const L = isAr ? {
            title: 'فاتورة الدفع', company: 'شركة نون', sub: 'خرسانة جاهزة',
            invLabel: 'رقم الفاتورة:', dateLabel: 'تاريخ الإصدار:',
            entryInv: 'فاتورة الإدخال:', company_: 'الشركة:', location_: 'الموقع:',
            qty: 'الكمية:', rate_: 'السعر:', module_: 'الوحدة:',
            totalCost: 'التكلفة الإجمالية', totalPaid: 'إجمالي المدفوع', balanceDue: 'المبلغ المتبقي',
            colDate: 'تاريخ الدفع', colAmount: 'المبلغ', colIqd: 'بالدينار', colInvoice: 'الفاتورة', colNote: 'ملاحظة',
            noPayments: 'لا توجد مدفوعات مسجلة.',
            historyTitle: 'سجل المدفوعات',
            statusPaid: 'مدفوع بالكامل', statusUnpaid: 'دفعة جزئية / مديونية',
            genBy: 'أنشئ بواسطة', sysName: 'نظام إدارة لوجستكس برو',
        } : isKu ? {
            title: 'پسوڵەی پارەدان', company: 'کۆمپانیای نون', sub: 'بێتۆنی ئامادە',
            invLabel: 'ژمارەی پسوڵە:', dateLabel: 'بەرواری دەرکردن:',
            entryInv: 'پسوڵەی تۆمار:', company_: 'کۆمپانیا:', location_: 'شوێن:',
            qty: 'بڕ:', rate_: 'نرخ:', module_: 'مۆدیوڵ:',
            totalCost: 'کۆی تێچوو', totalPaid: 'کۆی پارەدراو', balanceDue: 'ماوەی پارە',
            colDate: 'بەرواری پارەدان', colAmount: 'بڕی پارە', colIqd: 'بە دینار', colInvoice: 'پسوڵە', colNote: 'تێبینی',
            noPayments: 'هیچ پارەدانێک تۆمارنەکراوە.',
            historyTitle: 'مێژووی پارەدان',
            statusPaid: 'تەواو پارەدراوە', statusUnpaid: 'پارەدانی بەشێک / قەرز',
            genBy: 'دروستکراوە لەلایەن', sysName: 'سیستەمی بەڕێوەبردنی لۆجیستیکس پرۆ',
        } : {
            title: 'Payment Invoice', company: 'NUN Company', sub: 'Ready Mix Concrete',
            invLabel: 'Invoice No:', dateLabel: 'Issue Date:',
            entryInv: 'Entry Invoice:', company_: 'Company:', location_: 'Location:',
            qty: 'Quantity:', rate_: 'Unit Price:', module_: 'Module:',
            totalCost: 'Total Cost', totalPaid: 'Total Paid', balanceDue: 'Balance Due',
            colDate: 'Payment Date', colAmount: 'Amount', colIqd: 'In IQD / USD', colInvoice: 'Invoice', colNote: 'Note',
            noPayments: 'No payments recorded.',
            historyTitle: 'Payment History',
            statusPaid: 'FULLY PAID', statusUnpaid: 'BALANCE DUE',
            genBy: 'Generated by', sysName: 'LogisticsPro Management System',
        };

        const statusColor = isPaid ? '#15803d' : '#dc2626';
        const statusBg = isPaid ? '#f0fdf4' : '#fef2f2';
        const statusBorder = isPaid ? '#86efac' : '#fca5a5';

        const rows = payments.map((p, i) => {
            const exR = parseFloat(p.exchange_rate) || rate;
            const amtRaw = parseFloat(p.amount || 0);
            const amtIqd = p.currency === 'IQD' ? amtRaw : amtRaw * exR;
            const amtUsd = p.currency === 'USD' ? amtRaw : amtIqd / exR;
            const bg = i % 2 === 0 ? '#fff' : '#f7f9ff';
            return `<tr style="background:${bg}">
                <td>${p.payment_date || '—'}</td>
                <td style="font-weight:700;color:#1a3a8f">${fmt(amtRaw, 2)} ${p.currency}</td>
                <td style="color:#15803d">${fmt(amtIqd, 0)} IQD<br><small style="color:#888">≈ $${fmt(amtUsd, 2)}</small></td>
                <td>${p.invoice || '—'}</td>
                <td style="color:#666;font-size:11px">${p.note || '—'}</td>
            </tr>`;
        }).join('');

        const html = `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head>
        <meta charset="UTF-8">
        <title>${L.title} — ${entry.name || ''}</title>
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
        .inv-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px}
        .inv-title{font-size:46px;font-weight:900;color:#1a2540;letter-spacing:-2px;text-transform:uppercase;line-height:1}
        .inv-subtitle{font-size:12px;color:#4a5d75;margin-top:6px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
        .co-block{text-align:right}
        .co-logo{width:72px;height:auto;margin:0 0 8px auto;display:block;border-radius:8px}
        .co-name{font-size:15px;font-weight:900;color:#1a2540;letter-spacing:1px;text-transform:uppercase}
        .co-sub{font-size:10px;color:#7a91b0;text-transform:uppercase;letter-spacing:.1em;margin-top:2px}
        .meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:24px;padding:20px 22px;background:#f7f9ff;border-radius:12px;border:1px solid #e0e8f8}
        .meta-row{display:flex;flex-direction:column;gap:2px}
        .meta-lbl{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f}
        .meta-val{font-size:13px;font-weight:700;color:#1a2540}
        .inv-numbers{background:#1a3a8f;color:#fff;padding:14px 18px;border-radius:10px;text-align:right;font-size:12px;line-height:2;align-self:start}
        .inv-numbers strong{display:block;font-size:10px;opacity:.7;font-weight:600;text-transform:uppercase;letter-spacing:.08em}
        .summary{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:24px}
        .sum-box{padding:14px 16px;border-radius:10px;border:1px solid #e0e8f8}
        .sum-box.paid{border-color:#86efac;background:#f0fdf4}
        .sum-box.bal{border-color:#fca5a5;background:#fef2f2}
        .sum-box.bal.zero{border-color:#86efac;background:#f0fdf4}
        .sum-lbl{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:#4a5d75;margin-bottom:6px}
        .sum-lbl.paid{color:#15803d}
        .sum-lbl.bal{color:#dc2626}
        .sum-lbl.zero{color:#15803d}
        .sum-val{font-size:18px;font-weight:900;color:#1a2540;letter-spacing:-.5px}
        .sum-val.paid{color:#15803d}
        .sum-val.bal{color:#dc2626}
        .sum-val.zero{color:#15803d}
        .sum-sub{font-size:10.5px;color:#888;margin-top:3px}
        .section-lbl{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#1a3a8f;margin-bottom:10px;padding-bottom:6px;border-bottom:2px solid #e0e8f8}
        table{width:100%;border-collapse:collapse;margin-bottom:20px}
        thead tr{background:#1a3a8f;color:#fff}
        thead th{padding:10px 13px;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.1em}
        tbody td{padding:9px 13px;border-bottom:1px solid #edf1f8;font-size:11.5px;color:#2d3a5e;vertical-align:top}
        tbody td small{font-size:10px;color:#999;display:block}
        .status-bar{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-radius:10px;margin-bottom:24px;border:1.5px solid ${statusBorder};background:${statusBg}}
        .status-badge{font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:.08em;color:${statusColor}}
        .status-detail{font-size:12px;color:${statusColor};font-weight:600}
        .inv-footer{display:flex;justify-content:space-between;border-top:2px solid #e5e9f5;padding-top:20px;margin-top:8px}
        .notes-text{font-size:11px;color:#7a91b0;max-width:280px;line-height:1.6}
        [dir="rtl"] .co-block{text-align:left} [dir="rtl"] .co-logo{margin:0 0 8px 0}
        [dir="rtl"] .inv-numbers{text-align:left} [dir="rtl"] .inv-title{letter-spacing:0}
        @media print{@page{margin:0;size:A4}body,thead tr,.g{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
        </style>${AutoI18n.docHead(lang)}</head><body>
        <div class="g g1"></div><div class="g g2"></div><div class="g g3"></div><div class="g g4"></div>
        <div class="g g5"></div><div class="g g6"></div><div class="g g7"></div><div class="g g8"></div>
        <div class="page">
            <div class="inv-top">
                <div>
                    <div class="inv-title">${L.title}</div>
                    <div class="inv-subtitle">${L.module_} ${modLabel}</div>
                </div>
                <div class="co-block">
                    <img src="${logoUrl}" class="co-logo" alt="Logo">
                    <div class="co-name">${L.company}</div>
                    <div class="co-sub">${L.sub}</div>
                </div>
            </div>

            <div style="display:flex;gap:16px;margin-bottom:24px;align-items:start">
                <div class="meta-grid" style="flex:1">
                    <div class="meta-row">
                        <span class="meta-lbl">${L.entryInv}</span>
                        <span class="meta-val">${entry.invoice || '—'}</span>
                    </div>
                    <div class="meta-row">
                        <span class="meta-lbl">${L.company_}</span>
                        <span class="meta-val">${entry.company || '—'}</span>
                    </div>
                    <div class="meta-row">
                        <span class="meta-lbl">${L.location_}</span>
                        <span class="meta-val">${entry.location || '—'}</span>
                    </div>
                    <div class="meta-row">
                        <span class="meta-lbl">${L.qty}</span>
                        <span class="meta-val">${AutoI18n.tr(`${fmt(parseFloat(entry.quantity || 0), 2)} t`, lang)} &nbsp;@&nbsp; ${fmt(parseFloat(entry.price || 0), 2)} ${entry.currency || ''}</span>
                    </div>
                </div>
                <div class="inv-numbers">
                    <strong>${L.invLabel}</strong>${invNo}
                    <br><strong>${L.dateLabel}</strong>${issueDate}
                    <br><strong>${L.rate_}</strong>${rate.toLocaleString()} IQD/USD
                </div>
            </div>

            <div class="summary">
                <div class="sum-box">
                    <div class="sum-lbl">${L.totalCost}</div>
                    <div class="sum-val">${fmt(totIqd, 0)} IQD</div>
                    <div class="sum-sub">≈ $${fmt(totUsd, 2)}</div>
                </div>
                <div class="sum-box paid">
                    <div class="sum-lbl paid">${L.totalPaid}</div>
                    <div class="sum-val paid">${fmt(paidIqd, 0)} IQD</div>
                    <div class="sum-sub">≈ $${fmt(paidUsd, 2)}</div>
                </div>
                <div class="sum-box bal${isPaid ? ' zero' : ''}">
                    <div class="sum-lbl bal${isPaid ? ' zero' : ''}">${L.balanceDue}</div>
                    <div class="sum-val bal${isPaid ? ' zero' : ''}">${fmt(balIqd, 0)} IQD</div>
                    <div class="sum-sub">≈ $${fmt(balUsd, 2)}</div>
                </div>
            </div>

            <div class="status-bar">
                <div class="status-badge">${isPaid ? '✓ ' : '⚠ '}${isPaid ? L.statusPaid : L.statusUnpaid}</div>
                <div class="status-detail">${AutoI18n.tr(`${payments.length} payment(s) · ${fmt(paidIqd, 0)} IQD paid · ${isPaid ? '0' : fmt(balIqd, 0)} IQD remaining`, lang)}</div>
            </div>

            <div class="section-lbl">${L.historyTitle}</div>
            <table>
                <thead><tr>
                    <th>${L.colDate}</th>
                    <th>${L.colAmount}</th>
                    <th>${L.colIqd}</th>
                    <th>${L.colInvoice}</th>
                    <th>${L.colNote}</th>
                </tr></thead>
                <tbody>${rows || `<tr><td colspan="5" style="text-align:center;padding:2rem;color:#999">${L.noPayments}</td></tr>`}</tbody>
            </table>

            <div class="inv-footer">
                <div>
                    <div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:#1a3a8f;margin-bottom:4px">${L.genBy}</div>
                    <div style="font-size:12px;color:#4a5d75">${L.sysName}<br><strong style="color:#1a3a8f">${issueDate}</strong></div>
                </div>
                <div class="notes-text">${entry.name || ''} · <bdi>${entry.entry_date || ''}</bdi><br>${AutoI18n.tr(`${payments.length} payment(s) · ${fmt(paidIqd, 0)} IQD`, lang)}</div>
            </div>
        </div>
        <script>setTimeout(() => window.print(), 700);<\/script>
        </body></html>`;

        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    // ============================================================
    //  NAVIGATION — back to Financial Analysis tab
    // ============================================================
    const backToFinancial = () => {
        const mod = activeMod;
        if (!mod) return;
        if (typeof showView === 'function') showView(`${mod}-module`);
        if (typeof updateSidebarNav === 'function') updateSidebarNav(`${mod}-module`);
        if (typeof activateModuleTab === 'function') activateModuleTab(mod, `${mod}-financial`);
    };

    // ============================================================
    //  COMPANY MANAGEMENT — Supplier Financial Files
    // ============================================================

    const initWithCompanies = async (mod) => {
        activeMod = mod;

        // Reset any leftover supplier filter from previous navigation
        state[mod].activeCompanyFilter = null;
        const banner = document.getElementById(`${mod}-company-filter-banner`);
        if (banner) banner.remove();
        const fieldId = _nameFieldId[mod];
        if (fieldId) {
            const nameEl = document.getElementById(fieldId);
            if (nameEl) {
                nameEl.readOnly = false;
                nameEl.style.background = '';
                nameEl.style.borderColor = '';
                nameEl.title = '';
            }
        }

        if (typeof showView === 'function') showView(`mat-${mod}-companies-view`);
        if (typeof updateSidebarNav === 'function') updateSidebarNav(`${mod}-module`);
        await loadCompanies(mod);
        load(mod); // pre-load entries in background
        if (typeof fetchModuleData === 'function') fetchModuleData(mod); // entries for the Reports tab
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';
        const formCard = document.getElementById(`mat-${mod}-company-form-card`);
        if (formCard) formCard.style.display = canEdit ? '' : 'none';
    };

    const loadCompanies = async (mod) => {
        try {
            const res = await api({ action: 'get_mat_companies', table: mod });
            if (res.error) { showToast(res.error, 'error'); return; }
            state[mod].companies = res.companies || [];
            renderCompaniesTable(mod);
        } catch (e) {
            console.error('MaterialFinance.loadCompanies', e);
        }
    };

    const renderCompaniesTable = (mod) => {
        const tbody = document.getElementById(`mat-${mod}-companies-tbody`);
        if (!tbody) return;
        const companies = state[mod].companies || [];
        const canEdit = typeof currentUserRole !== 'undefined' && currentUserRole !== 'viewer';

        if (!companies.length) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--text-secondary);">${canEdit ? 'No supplier files yet. Add one above.' : 'No data here.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = companies.map((c, i) => {
            const netStyle = c.net_iqd > 0.01 ? 'color:#ef4444;font-weight:700;' : 'color:#22c55e;font-weight:700;';
            return `<tr>
                <td>${i + 1}</td>
                <td style="font-weight:600;">${c.name}</td>
                <td style="color:var(--text-secondary);">${c.note || '—'}</td>
                <td>${fmt(c.entries_iqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(c.entries_usd, 2)}</small></td>
                <td style="color:#22c55e;">${fmt(c.paid_iqd, 0)} IQD<br><small style="color:var(--text-secondary);">≈ $${fmt(c.paid_usd, 2)}</small></td>
                <td style="${netStyle}">${fmt(c.net_iqd, 0)} IQD<br><small style="color:var(--text-secondary);font-weight:400;">≈ $${fmt(c.net_usd, 2)}</small></td>
                <td style="text-align:right;white-space:nowrap;">
                    <button class="btn btn-primary btn-sm" data-cname="${c.name.replace(/"/g, '&quot;')}"
                        onclick="MaterialFinance.viewCompanyEntries('${mod}', this.dataset.cname)" style="margin-right:.3rem;">
                        <i class="fa-solid fa-receipt"></i> View Entries
                    </button>
                    ${canEdit ? `
                    <button class="btn btn-secondary btn-sm" onclick="MaterialFinance.editCompany('${mod}','${c.id}')" style="margin-right:.3rem;">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="MaterialFinance.deleteCompany('${mod}','${c.id}')" style="color:#ef4444;border-color:rgba(239,68,68,.3);">
                        <i class="fa-solid fa-trash"></i>
                    </button>` : ''}
                </td>
            </tr>`;
        }).join('');
    };

    const saveCompany = async (mod) => {
        const name = document.getElementById(`mat-${mod}-company-name`)?.value.trim();
        if (!name) { showToast('Supplier name is required.', 'warn'); return; }

        const payload = {
            id:   state[mod].editingCompanyId || '',
            name,
            note: document.getElementById(`mat-${mod}-company-note`)?.value.trim() || '',
        };

        const res = await api({ action: 'save_mat_company', table: mod }, payload);
        if (res.error) { showToast(res.error, 'error'); return; }

        showToast(state[mod].editingCompanyId ? 'Supplier updated.' : 'Supplier saved.', 'success');
        cancelCompanyEdit(mod);
        await loadCompanies(mod);
    };

    const editCompany = (mod, id) => {
        const c = (state[mod].companies || []).find(x => x.id === id);
        if (!c) return;
        state[mod].editingCompanyId = id;

        const s = eid => document.getElementById(eid);
        s(`mat-${mod}-company-editing-id`).value = c.id;
        s(`mat-${mod}-company-name`).value        = c.name;
        s(`mat-${mod}-company-note`).value        = c.note || '';

        const titleEl = s(`mat-${mod}-company-form-title`);
        if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-pen"></i> Edit Supplier`;
        const cancelBtn = s(`mat-${mod}-company-cancel-btn`);
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';

        s(`mat-${mod}-company-form-card`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const cancelCompanyEdit = (mod) => {
        state[mod].editingCompanyId = null;

        [`mat-${mod}-company-editing-id`, `mat-${mod}-company-name`, `mat-${mod}-company-note`].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = '';
        });

        const titleEl = document.getElementById(`mat-${mod}-company-form-title`);
        if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-plus"></i> New Supplier / File`;
        const cancelBtn = document.getElementById(`mat-${mod}-company-cancel-btn`);
        if (cancelBtn) cancelBtn.style.display = 'none';
    };

    const deleteCompany = (mod, id) => {
        const doDelete = async () => {
            const res = await api({ action: 'delete_mat_company', table: mod, id });
            if (res.error) { showToast(res.error, 'error'); return; }
            showToast('Supplier deleted.', 'success');
            await Promise.all([loadCompanies(mod), load(mod)]);
        };
        if (typeof showConfirmDialog === 'function') {
            showConfirmDialog('Delete this supplier and all its entries/payments?', doDelete, 'danger', 'Confirm Delete', 'Delete', 'Cancel');
        } else if (confirm('Delete this supplier and all its entries/payments?')) {
            doDelete();
        }
    };

    // Map each module to its entry form NAME field ID (supplier name goes into Name, not Company)
    const _nameFieldId = { transport: 'name', additives: 'additives-name', stone: 'stone-name', cemet: 'cemet-name' };

    const viewCompanyEntries = (mod, name) => {
        state[mod].activeCompanyFilter = name;

        // Auto-fill the Name field in the New Entry form and lock it to this supplier
        const fieldId = _nameFieldId[mod];
        if (fieldId) {
            const nameEl = document.getElementById(fieldId);
            if (nameEl) {
                nameEl.value = name;
                nameEl.readOnly = true;
                nameEl.style.background = 'rgba(79,142,247,.08)';
                nameEl.style.borderColor = 'rgba(79,142,247,.4)';
                nameEl.title = `Locked to supplier: ${name}`;
            }
        }

        // Clear the text search so it doesn't interfere
        const searchEl = document.getElementById(`${mod}-fin-search`);
        if (searchEl) searchEl.value = '';

        if (typeof showView === 'function') showView(`${mod}-module`);
        if (typeof updateSidebarNav === 'function') updateSidebarNav(`${mod}-module`);
        if (typeof activateModuleTab === 'function') activateModuleTab(mod, `${mod}-financial`);
        renderTable(mod);
    };

    const clearCompanyFilter = (mod) => {
        state[mod].activeCompanyFilter = null;

        // Unlock the Name field in the New Entry form
        const fieldId = _nameFieldId[mod];
        if (fieldId) {
            const nameEl = document.getElementById(fieldId);
            if (nameEl) {
                nameEl.readOnly = false;
                nameEl.style.background = '';
                nameEl.style.borderColor = '';
                nameEl.title = '';
            }
        }

        const bannerId = `${mod}-company-filter-banner`;
        const banner = document.getElementById(bannerId);
        if (banner) banner.remove();
        if (typeof showView === 'function') showView(`mat-${mod}-companies-view`);
        if (typeof updateSidebarNav === 'function') updateSidebarNav(`${mod}-module`);
    };

    // ============================================================
    //  Public API
    // ============================================================
    return {
        load, renderTable,
        openPayments, savePayment, editPayment, cancelEditPayment, deletePayment,
        printInvoice,
        printFinancialAnalysis,
        backToFinancial,
        openPayAll, closePayAll, confirmPayAll, updatePayAllPreview, onPayAllMonthChange,
        openPaymentHistory, renderPaymentHistory, backFromPaymentHistory, printPaymentHistory,
        deletePaymentFromHistory,
        getActiveCompanyFilter: (mod) => state[mod]?.activeCompanyFilter || null,
        initWithCompanies, loadCompanies, renderCompaniesTable,
        saveCompany, editCompany, cancelCompanyEdit, deleteCompany, viewCompanyEntries, clearCompanyFilter,
    };
})();
