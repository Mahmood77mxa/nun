// ============================================================
//  forms.js — Form submission, live preview, dimension calculator
// ============================================================

// ---- Live price × qty preview ----
function setupPreview(priceId, tpPriceId, qtyId, previewId, currencyId, altId, exchRateId) {
    const priceEl    = document.getElementById(priceId);
    const tpPriceEl  = document.getElementById(tpPriceId);
    const qtyEl      = document.getElementById(qtyId);
    const previewEl  = document.getElementById(previewId);
    const currencyEl = document.getElementById(currencyId);
    const altEl      = altId ? document.getElementById(altId) : null;
    const exchRateEl = exchRateId ? document.getElementById(exchRateId) : null;
    if (!priceEl || !qtyEl || !previewEl) return;

    function calc() {
        const rate  = (exchRateEl && exchRateEl.value) ? parseFloat(exchRateEl.value) : getExchangeRate();
        const p     = parseFloat(priceEl.value) || 0;
        const tp    = (tpPriceEl && tpPriceEl.value) ? parseFloat(tpPriceEl.value) : 0;
        const q     = parseFloat(qtyEl.value)   || 0;
        const total = (p + tp) * q;
        const cur   = currencyEl ? currencyEl.value : 'USD';
        
        if (cur === 'USD') {
            previewEl.textContent = `$${total.toFixed(2)} USD`;
            if (altEl) altEl.textContent = `≈ ${formatIQD(total * rate)}`;
        } else {
            previewEl.textContent = formatIQD(total);
            if (altEl) altEl.textContent = `≈ $${(total / rate).toFixed(2)} USD`;
        }
    }
    priceEl.addEventListener('input', calc);
    if (tpPriceEl) tpPriceEl.addEventListener('input', calc);
    qtyEl.addEventListener('input', calc);
    if (currencyEl) currencyEl.addEventListener('change', calc);
    if (exchRateEl) exchRateEl.addEventListener('input', calc);
}
setupPreview('price',          'transporter_price',          'quantity',          'total-preview',          'currency',          'preview-alt',          'entry-exchange-rate');
setupPreview('stone-price',    'stone-transporter-price',    'stone-quantity',    'stone-total-preview',    'stone-currency',    'stone-preview-alt',    'stone-exchange-rate');
setupPreview('additives-price','additives-transporter-price','additives-quantity','additives-total-preview','additives-currency','additives-preview-alt','additives-exchange-rate');
setupPreview('cemet-price',    'cemet-transporter-price',    'cemet-quantity',    'cemet-total-preview',    'cemet-currency',    'cemet-preview-alt',    'cemet-exchange-rate');

// ---- Set today's date on form load ----
const dateInput        = document.getElementById('date');
const stoneDateInput   = document.getElementById('stone-date');
const gasDateInput     = document.getElementById('gasoline-date');
const debtDateInput    = document.getElementById('debt-date');
const settleDateInput  = document.getElementById('settlement-date');
const addDateInput     = document.getElementById('additives-date');
const cemetDateInput   = document.getElementById('cemet-date');
if (dateInput)       dateInput.value       = localDateStr(new Date());
if (stoneDateInput)  stoneDateInput.value  = localDateStr(new Date());
if (gasDateInput)    gasDateInput.value    = localDateStr(new Date());
if (debtDateInput)   debtDateInput.value   = localDateStr(new Date());
if (settleDateInput) settleDateInput.value = localDateStr(new Date());
if (addDateInput)    addDateInput.value    = localDateStr(new Date());
if (cemetDateInput)  cemetDateInput.value  = localDateStr(new Date());

// ---- Form submission ----
function setupFormSubmission(formId, mod, fields) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const state    = moduleState[mod];
        const price    = parseFloat(document.getElementById(fields.price).value) || 0;
        const tpPriceEl = document.getElementById(fields.tpPrice);
        const tpPrice  = (tpPriceEl && tpPriceEl.value) ? parseFloat(tpPriceEl.value) : 0;
        const quantity = parseFloat(document.getElementById(fields.quantity).value) || 0;
        
        const exchEl   = document.getElementById(fields.exchRate);
        const exchRate = (exchEl && exchEl.value) ? parseFloat(exchEl.value) : getExchangeRate();

        const entry = {
            id:               state.editingId || ('TRP-' + Date.now().toString().slice(-6)),
            date:             document.getElementById(fields.date).value,
            name:             document.getElementById(fields.name).value.trim(),
            price, 
            transporter_price: tpPrice,
            quantity,  
            total:            (price + tpPrice) * quantity,
            currency:         document.getElementById(fields.currency).value || 'USD',
            exchange_rate:    exchRate,
            transporter_name: document.getElementById(fields.transporter).value.trim(),
            plate_no:         document.getElementById(fields.plate).value.trim(),
            location:         document.getElementById(fields.location).value.trim(),
            company:          document.getElementById(fields.company).value.trim(),
            invoice:          document.getElementById(fields.invoice).value.trim(),
            note:             fields.note ? document.getElementById(fields.note)?.value.trim() : null,
            // Auto-send to debt ledger (Baghdad)
            send_to_debt:    true,
            debt_percentage: 70,
            debt_status:     'unpaid'
        };
        const action = state.editingId ? 'update_entry' : 'save_entry';
        try {
            const resp = await fetch(`api.php?action=${action}&table=${mod}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(entry)
            });
            const data = await resp.json();
            if (data.success) {
                form.reset();
                // reset() blanks the locked supplier name — restore it so the next entry stays linked
                const supplier = (typeof MaterialFinance !== 'undefined') ? MaterialFinance.getActiveCompanyFilter(mod) : null;
                if (supplier) document.getElementById(fields.name).value = supplier;
                if (dateInput      && mod === 'transport') dateInput.value      = localDateStr(new Date());
                if (stoneDateInput && mod === 'stone')     stoneDateInput.value = localDateStr(new Date());
                if (addDateInput   && mod === 'additives') addDateInput.value   = localDateStr(new Date());
                if (cemetDateInput && mod === 'cemet')     cemetDateInput.value = localDateStr(new Date());
                const submitBtn = document.getElementById(fields.submitBtn);
                if (state.editingId) {
                    showToast(t('entry_updated'));
                    state.editingId = null;
                    if (submitBtn) submitBtn.textContent = t('save_entry');
                } else { showToast(t('entry_saved')); }
                fetchModuleData(mod);
            } else { showWarnDialog((t('failed_save') || 'Failed to save entry: ') + (data.error || ''), 'danger'); }
        } catch { showWarnDialog(t('server_unreachable') || 'Server unreachable. Please try again.', 'danger'); }
    });
}

setupFormSubmission('entry-form', 'transport', {
    price: 'price', tpPrice: 'transporter_price', quantity: 'quantity', date: 'date', name: 'name', currency: 'currency', exchRate: 'entry-exchange-rate',
    transporter: 'transporter_name', plate: 'plate_no', location: 'location',
    company: 'company', invoice: 'invoice', note: 'note', submitBtn: 'submit-btn-entry'
});
setupFormSubmission('stone-entry-form', 'stone', {
    price: 'stone-price', tpPrice: 'stone-transporter-price', quantity: 'stone-quantity', date: 'stone-date', name: 'stone-name', currency: 'stone-currency', exchRate: 'stone-exchange-rate',
    transporter: 'stone-transporter', plate: 'stone-plate', location: 'stone-location',
    company: 'stone-company', invoice: 'stone-invoice', note: 'stone-note', submitBtn: 'stone-submit-btn'
});
setupFormSubmission('additives-entry-form', 'additives', {
    price: 'additives-price', tpPrice: 'additives-transporter-price', quantity: 'additives-quantity', date: 'additives-date', name: 'additives-name', currency: 'additives-currency', exchRate: 'additives-exchange-rate',
    transporter: 'additives-transporter', plate: 'additives-plate', location: 'additives-location',
    company: 'additives-company', invoice: 'additives-invoice', note: 'additives-note', submitBtn: 'additives-submit-btn'
});
setupFormSubmission('cemet-entry-form', 'cemet', {
    price: 'cemet-price', tpPrice: 'cemet-transporter-price', quantity: 'cemet-quantity', date: 'cemet-date', name: 'cemet-name', currency: 'cemet-currency', exchRate: 'cemet-exchange-rate',
    transporter: 'cemet-transporter', plate: 'cemet-plate', location: 'cemet-location',
    company: 'cemet-company', invoice: 'cemet-invoice', note: 'cemet-note', submitBtn: 'cemet-submit-btn'
});

// Gasoline custom submission
const gasForm = document.getElementById('gasoline-entry-form');
if (gasForm) {
    gasForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const state = moduleState['gasoline'];
        const entry = {
            id:       state.editingId || ('GAS-' + Date.now().toString().slice(-6)),
            date:     gasDateInput.value,
            name:     document.getElementById('gasoline-name').value.trim(),
            plate_no: '', // Removed from UI
            litter:   parseFloat(document.getElementById('gasoline-litter').value) || 0,
            invoice:  document.getElementById('gasoline-invoice').value.trim(),
            note:     document.getElementById('gasoline-note').value.trim()
        };
        const action = state.editingId ? 'update_entry' : 'save_entry';
        try {
            const resp = await fetch(`api.php?action=${action}&table=gasoline`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(entry)
            });
            const data = await resp.json();
            if (data.success) {
                gasForm.reset();
                if (gasDateInput) gasDateInput.value = localDateStr(new Date());
                const submitBtn = document.getElementById('gasoline-submit-btn');
                if (state.editingId) {
                    showToast(t('entry_updated'));
                    state.editingId = null;
                    if (submitBtn) submitBtn.textContent = t('save_entry');
                } else { showToast(t('entry_saved')); }
                fetchModuleData('gasoline');
            } else { showWarnDialog((t('failed_save') || 'Failed to save entry: ') + (data.error || ''), 'danger'); }
        } catch { showWarnDialog(t('server_unreachable') || 'Server unreachable. Please try again.', 'danger'); }
    });
}

// ---- Dimension calculator (m × m → tons) ----
const dimMap = {
    transport: { panel: 'dim-calc-transport', len: 't-length', wid: 't-width', qty: 'quantity' },
    stone:     { panel: 'dim-calc-stone',     len: 's-length', wid: 's-width', qty: 'stone-quantity' },
    additives: { panel: 'dim-calc-additives', len: 'a-length', wid: 'a-width', qty: 'additives-quantity' },
    // Baghdad shorthands
    t:         { panel: 'dim-calc-panel-t',   len: 'dim-l-t',    wid: 'dim-w-t',    qty: 'quantity' },
    s:         { panel: 'dim-calc-panel-s',   len: 'dim-l-s',    wid: 'dim-w-s',    qty: 'stone-quantity' }
};

window.toggleDimCalc = function (mod) {
    const panel = document.getElementById(dimMap[mod].panel);
    if (panel) panel.classList.toggle('hidden');
};

window.calcDim = function (mod) {
    const m   = dimMap[mod];
    const l   = parseFloat(document.getElementById(m.len).value) || 0;
    const w   = parseFloat(document.getElementById(m.wid).value) || 0;
    const btn = document.querySelector(`#${m.panel} .dim-use-btn`);
    if (btn) btn.innerHTML = (l * w) > 0 ? `<i class="fa-solid fa-arrow-down"></i> Use ${(l * w).toFixed(2)} m²` : `<i class="fa-solid fa-arrow-down"></i> ` + (t('use_value') || 'Use this value');
};

window.useDimResult = function (mod) {
    const m   = dimMap[mod];
    const l   = parseFloat(document.getElementById(m.len).value) || 0;
    const w   = parseFloat(document.getElementById(m.wid).value) || 0;
    const res = l * w;
    if (res <= 0) return;
    const qtyEl = document.getElementById(m.qty);
    if (qtyEl) { qtyEl.value = res.toFixed(4); qtyEl.dispatchEvent(new Event('input')); }
};
