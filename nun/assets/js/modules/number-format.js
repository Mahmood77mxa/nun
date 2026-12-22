// ============================================================
//  number-format.js — System-wide thousand-separator formatting
//
//  Strategy:
//  1. Patch window.parseFloat / window.parseInt to strip commas
//     before parsing → zero changes needed in any other JS file.
//  2. Convert every input[type="number"] to type="text" at runtime
//     so the browser allows comma characters.
//  3. Format the display with commas as the user types.
//  4. MutationObserver catches dynamically injected inputs
//     (modals, tab reveals, etc.).
// ============================================================

// ── 1. Patch global parsers ───────────────────────────────────
;(function() {
    const _pf = window.parseFloat;
    window.parseFloat = function(val) {
        if (typeof val === 'string') val = val.replace(/,/g, '');
        return _pf(val);
    };

    const _pi = window.parseInt;
    window.parseInt = function(val, radix) {
        if (typeof val === 'string') val = val.replace(/,/g, '');
        return _pi(val, radix);
    };
})();

// ── 2. Formatting helpers ─────────────────────────────────────
function _addCommas(str) {
    // str = integer-part string (no sign, no decimals)
    return str.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function _formatVal(raw) {
    // raw = string with digits, optional leading '-', optional '.'
    if (raw === '' || raw === '-') return raw;
    const neg    = raw.startsWith('-');
    const clean  = raw.replace(/^-/, '');
    const dotIdx = clean.indexOf('.');
    const intStr = dotIdx >= 0 ? clean.slice(0, dotIdx) : clean;
    const decStr = dotIdx >= 0 ? clean.slice(dotIdx) : ''; // includes '.'
    return (neg ? '-' : '') + _addCommas(intStr || '0') + decStr;
}

// ── 3. Apply formatting in-place, preserve cursor position ────
function _applyFormat(el) {
    const old   = el.value;
    const pos   = el.selectionStart;

    // Strip everything except digits, dot, leading minus
    const isNeg = old.startsWith('-');
    const clean  = old.replace(/[^0-9.]/g, '');
    // Preserve at most one dot
    const parts  = clean.split('.');
    const intStr = parts[0];
    const decStr = parts.length > 1 ? '.' + parts.slice(1).join('') : '';
    const raw    = (isNeg && intStr ? '-' : '') + intStr + decStr;

    const formatted = _formatVal(raw);

    if (formatted === old) return; // nothing changed → keep cursor
    el.value = formatted;

    // Adjust cursor: count how many commas were before the old cursor position
    // then reposition in the new string at the same digit offset.
    const digitsBeforeCursor = old.slice(0, pos).replace(/[^0-9.]/g, '').length;
    let counted = 0, newPos = 0;
    for (let i = 0; i < formatted.length; i++) {
        if (/[0-9.]/.test(formatted[i])) counted++;
        if (counted === digitsBeforeCursor) { newPos = i + 1; break; }
        newPos = i + 1;
    }
    try { el.setSelectionRange(newPos, newPos); } catch (_) {}
}

// ── 4. Keydown guard — block non-numeric characters ───────────
function _onKeydown(e) {
    // Always allow control keys
    if (
        e.ctrlKey || e.metaKey || e.altKey ||
        ['Backspace','Delete','Tab','Enter','Escape',
         'ArrowLeft','ArrowRight','ArrowUp','ArrowDown',
         'Home','End','F1','F2','F3','F4','F5','F11','F12'].includes(e.key)
    ) return;

    const el  = e.target;
    const val = el.value;

    // Allow digits
    if (/^\d$/.test(e.key)) return;

    // Allow one decimal point
    if (e.key === '.' && !val.replace(/,/g, '').includes('.')) return;

    // Allow minus only at position 0 and only once
    if (e.key === '-' && el.selectionStart === 0 && !val.includes('-')) return;

    // Block everything else
    e.preventDefault();
}

// ── 5. Wire up a single input element ─────────────────────────
function _setup(el) {
    if (el._numFmt) return;   // already done
    el._numFmt = true;

    // Convert type — must remove then re-set to bypass browser guards
    try {
        el.setAttribute('type', 'text');
        el.setAttribute('inputmode',
            (el.step && !String(el.step).includes('.')) ? 'numeric' : 'decimal'
        );
    } catch (_) {}

    // Format any pre-filled value
    if (el.value !== '') {
        el.value = _formatVal(el.value.replace(/,/g, ''));
    }

    el.addEventListener('input',   () => _applyFormat(el));
    el.addEventListener('keydown', _onKeydown);

    // Clean trailing dot on blur
    el.addEventListener('blur', () => {
        if (el.value.endsWith('.')) el.value = el.value.slice(0, -1);
        // Re-format in case user pasted something
        _applyFormat(el);
    });
}

// ── 6. Scan a subtree for unprocessed number inputs ───────────
function _scanAndSetup(root) {
    (root || document)
        .querySelectorAll('input[type="number"], input[data-numfmt]')
        .forEach(_setup);
}

// ── 7. Initialise on DOMContentLoaded ─────────────────────────
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => _scanAndSetup(document));
} else {
    _scanAndSetup(document);
}

// ── 8. MutationObserver for dynamically added inputs ──────────
//  (modals, archive panels, contraction forms, etc.)
const _mo = new MutationObserver(mutations => {
    for (const m of mutations) {
        for (const node of m.addedNodes) {
            if (node.nodeType !== 1) continue;
            if (node.matches('input[type="number"], input[data-numfmt]')) {
                _setup(node);
            }
            node.querySelectorAll?.('input[type="number"], input[data-numfmt]')
                .forEach(_setup);
        }
    }
});

(document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', () =>
          _mo.observe(document.body, { childList: true, subtree: true }))
    : _mo.observe(document.body, { childList: true, subtree: true })
);
