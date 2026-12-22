// ============================================================
//  utils.js — Shared helpers & formatters
// ============================================================

function getMonthNames() {
    return [1,2,3,4,5,6,7,8,9,10,11,12].map(i => (typeof t === 'function' ? t('month_' + i) : null) || [
        'January','February','March','April','May','June',
        'July','August','September','October','November','December'
    ][i - 1]);
}

function localDateStr(d) {
    const y   = d.getFullYear();
    const m   = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return [d.getUTCFullYear(), weekNo];
}

function getExchangeRate() {
    return parseFloat(localStorage.getItem('iqd_rate') || '1480') || 1480;
}

function formatIQD(amount) {
    return Math.round(amount).toLocaleString() + ' IQD';
}

function toUSD(amount, currency, rate) {
    const r = rate || getExchangeRate();
    return currency === 'IQD' ? amount / r : amount;
}

function toIQD(amount, currency, rate) {
    const r = rate || getExchangeRate();
    return currency === 'USD' ? amount * r : amount;
}

// ---- Toast notification ----
const toast = document.getElementById('toast');
function showToast(msg, type = 'success') {
    if (!toast) return;
    toast.innerHTML = msg || '';
    toast.className   = 'toast';
    if (type === 'warning') toast.classList.add('toast-warning');
    if (type === 'error')   toast.classList.add('toast-error');
    if (type === 'info')    toast.classList.add('toast-info');
    toast.classList.remove('hidden');
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.classList.add('hidden'), 300);
    }, 3000);
}

// ---- Custom Alert / Confirm Dialog ----
const _dlg = { backdrop: null, box: null, icon: null, title: null, msg: null, actions: null };

function _initDialog() {
    if (_dlg.backdrop) return;
    _dlg.backdrop = document.getElementById('warn-dialog-backdrop');
    _dlg.box      = document.getElementById('warn-dialog-box');
    _dlg.icon     = document.getElementById('warn-dialog-icon');
    _dlg.title    = document.getElementById('warn-dialog-title');
    _dlg.msg      = document.getElementById('warn-dialog-msg');
    _dlg.actions  = document.getElementById('warn-dialog-actions');
}

const _ICONS  = { warn: '<i class="fa-solid fa-triangle-exclamation"></i>', danger: '<i class="fa-solid fa-ban"></i>', info: '<i class="fa-solid fa-circle-info"></i>', success: '<i class="fa-solid fa-check"></i>' };
function _TITLES(type) {
    const map = { warn: 'dialog_warning', danger: 'dialog_error', info: 'dialog_info', success: 'dialog_success' };
    return (typeof t === 'function' && t(map[type])) || ({ warn:'Warning', danger:'Error', info:'Information', success:'Success' }[type] || 'Warning');
}

function _openDialog(type, title, msg) {
    _initDialog();
    _dlg.backdrop.dataset.type  = type;
    _dlg.icon.className         = `warn-dialog-icon-wrap type-${type}`;
    _dlg.icon.innerHTML         = _ICONS[type]  || '<i class="fa-solid fa-triangle-exclamation"></i>';
    _dlg.title.textContent      = title || _TITLES(type);
    _dlg.msg.textContent        = msg;
    _dlg.backdrop.classList.add('active');
    _dlg.backdrop.addEventListener('click', _onBackdropClick);
    document.addEventListener('keydown', _onEscKey);
    if (type === 'danger') {
        setTimeout(() => {
            _dlg.box.classList.add('shake');
            setTimeout(() => _dlg.box.classList.remove('shake'), 500);
        }, 80);
    }
}

function _closeDialog() {
    if (!_dlg.backdrop) return;
    _dlg.backdrop.classList.remove('active');
    _dlg.backdrop.removeEventListener('click', _onBackdropClick);
    document.removeEventListener('keydown', _onEscKey);
}

function _onBackdropClick(e) { if (e.target === _dlg.backdrop) _closeDialog(); }
function _onEscKey(e)        { if (e.key === 'Escape') _closeDialog(); }

/**
 * showWarnDialog(msg, type, title)
 * type: 'warn' | 'danger' | 'info' | 'success'
 */
function showWarnDialog(msg, type = 'warn', title = null) {
    _openDialog(type, title, msg);
    _dlg.actions.innerHTML = `<button class="btn btn-primary" id="warn-dialog-ok">${(typeof t === 'function' && t('dialog_ok')) || 'OK'}</button>`;
    document.getElementById('warn-dialog-ok').addEventListener('click', _closeDialog);
}

/**
 * showConfirmDialog(msg, onConfirm, type, title, confirmLabel, cancelLabel)
 */
function showConfirmDialog(msg, onConfirm, type = 'danger', title = null, confirmLabel = null, cancelLabel = null) {
    confirmLabel = confirmLabel || (typeof t === 'function' && t('dialog_confirm')) || 'Confirm';
    cancelLabel  = cancelLabel  || (typeof t === 'function' && t('cancel'))         || 'Cancel';
    const defaultTitle = type === 'danger'
        ? ((typeof t === 'function' && t('dialog_confirm_delete')) || 'Confirm Delete')
        : ((typeof t === 'function' && t('dialog_confirm'))        || 'Confirm');
    _openDialog(type, title || defaultTitle, msg);
    _dlg.actions.innerHTML = `
        <button class="btn btn-secondary" id="warn-dialog-cancel" style="min-width:110px;max-width:150px;width:auto;">${cancelLabel}</button>
        <button class="btn btn-danger"    id="warn-dialog-confirm" style="min-width:110px;max-width:150px;width:auto;">${confirmLabel}</button>`;
    document.getElementById('warn-dialog-cancel').addEventListener('click', _closeDialog);
    document.getElementById('warn-dialog-confirm').addEventListener('click', () => {
        _closeDialog();
        onConfirm();
    });
}

/**
 * showLangPickerDialog(onSelect)
 * Asked before every printed report and invoice.
 * onSelect(lang) is called with 'ku', 'ar' or 'en'; closing the dialog prints nothing.
 */
function showLangPickerDialog(onSelect) {
    _openDialog('info', t('doc_lang_title'), t('choose_doc_lang'));
    _dlg.actions.innerHTML = ['ku', 'ar', 'en'].map(code =>
        `<button type="button" class="btn ${code === currentLang ? 'btn-primary' : 'btn-secondary'}" value="${code}" lang="${code}" data-no-i18n
                 style="flex:1 1 0;justify-content:center;font-size:.95rem;">${LANGUAGES[code]}</button>`).join('');
    _dlg.actions.querySelectorAll('button').forEach(b =>
        b.addEventListener('click', () => { _closeDialog(); onSelect(b.value); }));
}

// ---- Column names for the phone table layout (tables.css shows data-label) ----
(function () {
    let queued = false;
    function labelTableCells() {
        queued = false;
        document.querySelectorAll('.main-content table').forEach(table => {
            const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
            if (!heads.length) return;
            table.querySelectorAll('tbody tr').forEach(tr => {
                if (tr.cells.length !== heads.length) return; // separator / "no data" rows
                [...tr.cells].forEach((td, i) => { if (td.dataset.label !== heads[i]) td.dataset.label = heads[i]; });
            });
        });
    }
    const root = document.querySelector('.main-content');
    if (!root) return;
    new MutationObserver(() => {
        if (queued) return;
        queued = true;
        setTimeout(labelTableCells, 50);
    }).observe(root, { childList: true, subtree: true, characterData: true });
})();
