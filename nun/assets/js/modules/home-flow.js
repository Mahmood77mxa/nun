// ============================================================
//  home-flow.js — Home page money flow chart (all modules)
//  Recorded vs paid per month, and per module, in USD.
// ============================================================

const HomeFlow = (() => {
    'use strict';

    const NAME_KEYS = {
        transport: 'general_transport', stone: 'crushed_stone', cemet: 'cemet', additives: 'additives',
        'gasoline-acct': 'gasoline_accounting', contraction: 'contraction', 'contraction-debt': 'flow_contraction_debt',
        purchasing: 'purchasing', debt: 'flow_debt',
    };
    const SERIES = ['recorded', 'paid'];
    const view = { range: '12', module: '', table: false };
    let modules = null;
    let root = null;
    let drawnWidth = 0;

    // ---- Helpers ----
    const el = (tag, cls, text) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    };
    const svgEl = (tag, attrs, text) => {
        const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const k in attrs) n.setAttribute(k, attrs[k]);
        if (text !== undefined) n.textContent = text;
        return n;
    };
    const money   = v => '$' + v.toLocaleString('en-US', { maximumFractionDigits: 2 });
    const compact = v => '$' + v.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });
    const name    = key => t(NAME_KEYS[key] || key);
    const serial  = m => +m.slice(0, 4) * 12 + (+m.slice(5) - 1);
    const fromSerial = s => `${Math.floor(s / 12)}-${String(s % 12 + 1).padStart(2, '0')}`;
    const longMonth  = m => `${getMonthNames()[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
    const shortMonth = m => currentLang === 'en'
        ? new Date(+m.slice(0, 4), +m.slice(5) - 1).toLocaleString('en-US', { month: 'short' }) + ' ' + m.slice(2, 4)
        : `${m.slice(5)}/${m.slice(2, 4)}`;

    // ---- Data for the current filters ----
    function slice() {
        const picked = modules.filter(m => !view.module || m.key === view.module);
        const now = new Date();
        const end = now.getFullYear() * 12 + now.getMonth();
        let first = end - (+view.range || 12) + 1, last = end;
        if (view.range === 'all') {
            const used = picked.flatMap(m => SERIES.flatMap(s => Object.keys(m[s] || {}))).map(serial);
            first = Math.min(end - 5, ...used);
            last  = Math.max(end, ...used);
        }
        const months = [];
        for (let s = first; s <= last; s++) months.push(fromSerial(s));
        const sum = (m, s) => m[s] ? months.reduce((a, k) => a + (m[s][k] || 0), 0) : null;
        const byMonth  = months.map(k => {
            const row = { month: k };
            SERIES.forEach(s => { row[s] = picked.reduce((a, m) => a + ((m[s] || {})[k] || 0), 0); });
            return row;
        });
        const byModule = picked.map(m => ({ key: m.key, recorded: sum(m, 'recorded'), paid: sum(m, 'paid') }));
        const totals = {};
        SERIES.forEach(s => { totals[s] = byMonth.reduce((a, r) => a + r[s], 0); });
        return { byMonth, byModule, totals };
    }

    // ---- Filters (one row, above everything they control) ----
    function select(label, value, options, onChange) {
        const s = el('select');
        s.setAttribute('aria-label', label);
        options.forEach(([v, text]) => { const o = el('option', '', text); o.value = v; s.append(o); });
        s.value = value;
        s.addEventListener('change', () => onChange(s.value));
        return s;
    }

    function filters() {
        const bar = el('div', 'flow-filters');
        const tableBtn = el('button', 'btn btn-secondary btn-sm', t(view.table ? 'flow_show_chart' : 'flow_show_table'));
        tableBtn.type = 'button';
        tableBtn.addEventListener('click', () => { view.table = !view.table; render(); });
        bar.append(
            select(t('flow_period'), view.range,
                [['6', t('flow_6m')], ['12', t('flow_12m')], ['24', t('flow_24m')], ['all', t('flow_all_time')]],
                v => { view.range = v; render(); }),
            select(t('flow_all_modules'), view.module,
                [['', t('flow_all_modules')], ...modules.map(m => [m.key, name(m.key)])],
                v => { view.module = v; render(); }),
            tableBtn);
        return bar;
    }

    function legend(totals) {
        const box = el('div', 'flow-legend');
        SERIES.forEach(s => {
            const item = el('div', 'flow-legend-item');
            item.append(el('span', `flow-swatch flow-bg-${s}`), el('span', 'flow-legend-name', t('flow_' + s)), el('strong', '', money(totals[s])));
            box.append(item);
        });
        return box;
    }

    // ---- Chart 1: grouped columns per month ----
    function niceStep(max) {
        const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw));
        return [1, 2, 2.5, 5, 10].find(k => k * p >= raw) * p;
    }

    function columns(rows, width, H) {
        const top = 12, bottom = 28, left = 52, right = 8, plotH = H - top - bottom;
        const step = niceStep(Math.max(...rows.flatMap(r => SERIES.map(s => r[s]))));
        const max  = step * Math.max(1, Math.ceil(Math.max(...rows.flatMap(r => SERIES.map(s => r[s]))) / step - 1e-9));
        const y    = v => top + plotH * (1 - v / max);
        const band = (width - left - right) / rows.length;
        const bar  = Math.max(1.5, Math.min(24, (band * .7 - 2) / 2));
        const every = Math.ceil(52 / band);

        const box = el('div', 'flow-plot');
        box.dir = 'ltr';
        const svg = svgEl('svg', { width, height: H, role: 'group', 'aria-label': t('flow_by_month') });
        for (let v = 0; v <= max + step / 2; v += step) {
            svg.append(svgEl('line', { x1: left, x2: width - right, y1: y(v), y2: y(v), class: v ? 'flow-grid' : 'flow-axis' }),
                       svgEl('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'flow-tick' }, compact(v)));
        }
        const tip = el('div', 'flow-tip');
        tip.hidden = true;

        rows.forEach((r, i) => {
            const mid = left + band * (i + .5);
            const g = svgEl('g', { class: 'flow-month', tabindex: 0, role: 'img',
                'aria-label': `${longMonth(r.month)}: ${SERIES.map(s => `${t('flow_' + s)} ${money(r[s])}`).join(', ')}` });
            g.append(svgEl('rect', { x: left + band * i, y: top, width: band, height: plotH, class: 'flow-hit' }));
            SERIES.forEach((s, j) => {
                if (r[s] <= 0) return;
                const h = Math.max(1, y(0) - y(r[s])), x = j ? mid + 1 : mid - 1 - bar, c = Math.min(4, bar / 2, h);
                g.append(svgEl('path', { class: `flow-fill-${s}`,
                    d: `M${x},${y(0)}v${-(h - c)}q0,${-c} ${c},${-c}h${bar - 2 * c}q${c},0 ${c},${c}v${h - c}z` }));
            });
            if ((rows.length - 1 - i) % every === 0)
                svg.append(svgEl('text', { x: mid, y: H - 8, 'text-anchor': 'middle', class: 'flow-tick' }, shortMonth(r.month)));

            const show = () => {
                tip.replaceChildren(el('div', 'flow-tip-title', longMonth(r.month)));
                SERIES.forEach(s => {
                    const line = el('div', 'flow-tip-row');
                    line.append(el('span', `flow-key flow-bg-${s}`), el('strong', '', money(r[s])), el('span', '', t('flow_' + s)));
                    tip.append(line);
                });
                tip.hidden = false;
                tip.style.left = Math.max(0, Math.min(width - tip.offsetWidth, mid - tip.offsetWidth / 2)) + 'px';
            };
            const hide = () => { tip.hidden = true; };
            g.addEventListener('pointerenter', show);
            g.addEventListener('pointerleave', hide);
            g.addEventListener('focus', show);
            g.addEventListener('blur', hide);
            svg.append(g);
        });
        box.append(svg, tip);
        return box;
    }

    // ---- Chart 2: bars per module (click opens the module) ----
    function bars(rows) {
        const max = Math.max(...rows.flatMap(r => SERIES.map(s => r[s] || 0)));
        const list = el('div', 'flow-bars');
        rows.forEach(r => {
            const row = el('button', 'flow-bar-row');
            row.type = 'button';
            row.addEventListener('click', () => openModule(r.key));
            row.append(el('span', 'flow-bar-name', name(r.key)));
            SERIES.forEach(s => {
                const line = el('span', 'flow-bar-line');
                line.title = t('flow_' + s);
                if (r[s] > 0) {
                    const fill = el('span', `flow-bar-fill flow-bg-${s}`);
                    fill.style.width = `max(2px, ${r[s] / max * 100}%)`;
                    line.append(fill);
                }
                line.append(el('span', 'flow-bar-value', r[s] === null ? '—' : compact(r[s])));
                row.append(line);
            });
            list.append(row);
        });
        return list;
    }

    // ---- Table view ----
    function table(firstHead, rows) {
        const wrap = el('div', 'table-responsive'), tbl = el('table'), head = el('tr'), body = el('tbody');
        [firstHead, ...SERIES.map(s => `${t('flow_' + s)} (USD)`)].forEach(h => head.append(el('th', '', h)));
        rows.forEach(([label, r]) => {
            const tr = el('tr');
            tr.append(el('td', '', label), ...SERIES.map(s => el('td', 'flow-num', r[s] === null ? '—' : money(r[s]))));
            body.append(tr);
        });
        const thead = el('thead');
        thead.append(head);
        tbl.append(thead, body);
        wrap.append(tbl);
        return wrap;
    }

    // ---- Render ----
    function render() {
        if (!root || !modules) return;
        const data = slice();
        const empty = !data.totals.recorded && !data.totals.paid;
        const card = el('div', 'glass-card flow-card');
        const monthCol = el('div', 'flow-col'), moduleCol = el('div', 'flow-col');

        root.replaceChildren(el('div', 'section-label', t('flow_title')), filters(), card);
        if (empty) {
            card.append(el('p', 'flow-empty', t('flow_empty')));
            return;
        }
        const grid = el('div', 'flow-grid-2');
        card.append(legend(data.totals), grid);
        grid.append(monthCol, moduleCol);
        monthCol.append(el('h3', '', t('flow_by_month')));
        moduleCol.append(el('h3', '', t('flow_by_module')));
        if (view.table) {
            monthCol.append(table(t('flow_month'), data.byMonth.map(r => [longMonth(r.month), r])));
            moduleCol.append(table(t('flow_module'), data.byModule.map(r => [name(r.key), r])));
        } else {
            drawnWidth = root.clientWidth;
            moduleCol.append(bars(data.byModule));
            // Side by side: match the height of the module list. Stacked: fixed height.
            const sideBySide = moduleCol.offsetTop === monthCol.offsetTop;
            const height = sideBySide ? Math.max(260, moduleCol.lastChild.offsetHeight) : 260;
            monthCol.append(columns(data.byMonth, Math.max(240, Math.floor(monthCol.clientWidth)), height));
        }
    }

    async function load() {
        root = document.getElementById('home-flow');
        if (!root) return;
        try {
            const data = await (await fetch('api.php?action=get_home_flow')).json();
            if (!data.success) { console.error('Home flow', data.error); return; }
            modules = data.modules;
            render();
        } catch (e) { console.error('Home flow', e); }
    }

    // Redraw when the available width changes (window resize, or home shown again)
    const host = document.getElementById('home-flow');
    if (host) new ResizeObserver(() => {
        if (modules && !view.table && host.clientWidth && host.clientWidth !== drawnWidth) {
            drawnWidth = host.clientWidth;
            requestAnimationFrame(render);
        }
    }).observe(host);

    return { load };
})();
