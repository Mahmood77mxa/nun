// ============================================================
//  pagination.js — Sliding-window table pagination
//
//  Window behaviour: shows 3 page buttons at a time.
//  Clicking the LAST button in the window advances the window:
//    [1,2,3] → click 3 → [3,4,5] → click 5 → [5,6,7]
//  Clicking before the window start rewinds it.
//  Prev/Next arrows always available.
// ============================================================

const PAGE_SIZE = 10;
const WIN_SIZE  = 3;

window.Pagination = (() => {
    const _s = {}; // state keyed by table-id

    // ── Slide window on page change ──────────────────────────
    function _slide(id, page) {
        const s     = _s[id];
        const total = _totalPages(id);
        page = Math.max(1, Math.min(page, total));

        const winEnd = s.win + WIN_SIZE - 1;

        if (page >= winEnd && page < total) {
            // Clicked the last button → advance window to start at this page
            s.win = page;
        } else if (page < s.win) {
            // Going backwards → rewind window
            s.win = Math.max(1, page - WIN_SIZE + 1);
        }
        // Clamp so window never runs past last page
        s.win = Math.min(s.win, Math.max(1, total - WIN_SIZE + 1));
        s.page = page;
    }

    function _totalPages(id) {
        return Math.max(1, Math.ceil(_s[id].rows.length / PAGE_SIZE));
    }

    // ── Auto-create or find the pagination container ─────────
    function _ensureContainer(id) {
        let el = document.getElementById(id + '-pg');
        if (!el) {
            const table = document.getElementById(id);
            if (!table) return null;
            const wrapper = table.closest('.table-responsive') || table.parentElement;
            el = document.createElement('div');
            el.id = id + '-pg';
            wrapper.insertAdjacentElement('afterend', el);
        }
        return el;
    }

    // ── Render page controls ─────────────────────────────────
    function _renderControls(id) {
        const s     = _s[id];
        const total = _totalPages(id);
        const el    = _ensureContainer(id);
        if (!el) return;

        if (total <= 1) { el.innerHTML = ''; return; }

        const from    = (s.page - 1) * PAGE_SIZE + 1;
        const to      = Math.min(s.page * PAGE_SIZE, s.rows.length);
        const winEnd  = Math.min(s.win + WIN_SIZE - 1, total);

        let html = '<div class="pg-wrap">';

        // ← Prev
        html += `<button class="pg-btn pg-nav" onclick="Pagination.go('${id}',${s.page - 1})" ${s.page === 1 ? 'disabled' : ''}>
            <i class="fa-solid fa-chevron-left"></i></button>`;

        // Page number buttons
        for (let p = s.win; p <= winEnd; p++) {
            html += `<button class="pg-btn${p === s.page ? ' pg-active' : ''}" onclick="Pagination.go('${id}',${p})">${p}</button>`;
        }

        // Next →
        html += `<button class="pg-btn pg-nav" onclick="Pagination.go('${id}',${s.page + 1})" ${s.page === total ? 'disabled' : ''}>
            <i class="fa-solid fa-chevron-right"></i></button>`;

        html += `<span class="pg-info">${from}–${to} of ${s.rows.length}</span>`;
        html += '</div>';

        el.innerHTML = html;
    }

    // ── Draw: render current page + controls ─────────────────
    function _draw(id) {
        const s     = _s[id];
        const slice = s.rows.slice((s.page - 1) * PAGE_SIZE, s.page * PAGE_SIZE);
        s.fn(slice);
        _renderControls(id);
    }

    // ── Public API ───────────────────────────────────────────
    return {
        /**
         * init(id, rows, renderFn)
         *   id       — table element id (e.g. 'entries-table')
         *   rows     — full filtered array
         *   renderFn — function(slice) that writes to the tbody
         */
        init(id, rows, renderFn) {
            if (!_s[id]) _s[id] = {};
            _s[id].rows = rows;
            _s[id].fn   = renderFn;
            _s[id].page = 1;
            _s[id].win  = 1;
            _draw(id);
        },

        /** Navigate to a specific page. */
        go(id, page) {
            if (!_s[id]) return;
            _slide(id, page);
            _draw(id);
        }
    };
})();
