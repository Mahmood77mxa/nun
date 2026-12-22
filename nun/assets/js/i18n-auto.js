// ============================================================
//  i18n-auto.js — Translates every text that has no data-i18n key
//  Uses lang.js (translations) + phrases.js (PHRASES). Load after both.
//  Only complete, known texts are replaced; anything else stays as it is.
//  Works on the page, on content added later by scripts, and on printed reports.
// ============================================================
const AutoI18n = (() => {
    'use strict';

    const ATTRS = ['placeholder', 'title', 'aria-label'];
    // Never translated: language names, and lists of saved client names
    // (clicking a name copies its text into the form, so it must stay as saved)
    const SKIP  = 'script, style, textarea, .suggestions-list, [data-lang-switch], [data-no-i18n]';
    const norm  = s => s.replace(/\s+/g, ' ').trim();
    const index = new Map();                          // English → { ar, ku }
    const back  = { ar: new Map(), ku: new Map() };   // Arabic → English, Kurdish → English
    let leaving = null;   // 'ar' or 'ku' while apply() switches away from it

    const put = (en, ar, ku, override) => {
        const k = norm(String(en || '')).toLowerCase();
        if (k && (override || !index.has(k))) index.set(k, { ar, ku });
        for (const [lang, s] of [['ar', ar], ['ku', ku]]) {
            if (s && !back[lang].has(norm(s))) back[lang].set(norm(s), en);
        }
    };
    Object.values(translations).forEach(e => put(e.en, e.ar, e.ku, false));
    Object.entries(PHRASES).forEach(([en, [ar, ku]]) => put(en, ar, ku, true));

    // To 'en' means back from the language that is being left
    const word = (text, lang) => lang === 'en' ? back[leaving].get(text) : index.get(text.toLowerCase())?.[lang];

    // Exact text first, then without surrounding symbols (": * — … emoji")
    function lookup(text, lang) {
        const hit = word(text, lang);
        if (hit) return hit;
        // \u064B-\u0652 are Arabic vowel marks: part of the word, not symbols
        const m = text.match(/^([^\p{L}\p{N}(]*)(.*?)([^\p{L}\p{N}\u064B-\u0652)%#!?]*)$/su);
        const core = m && m[2] && m[2] !== text ? word(m[2], lang) : null;
        return core ? m[1] + core.replace(/[.:…]+$/, '') + m[3] : null;
    }

    // Returns the translation, or null when the text is not known
    function find(text, lang, depth = 0) {
        const direct = lookup(text, lang);
        if (direct !== null || depth > 3) return direct;

        if (lang !== 'en') for (const [re, out] of PHRASE_PATTERNS) {
            const m = text.match(re);
            if (m) return out[lang === 'ar' ? 0 : 1].replace(/\$(\d)/g, (_, n) => {
                const part = m[n] || '';
                return find(norm(part), lang, depth + 1) ?? part;
            });
        }
        // "Title — name", "a · b", "a | b": translate the parts that are known
        for (const sep of [' — ', ' · ', ' | ']) {
            if (!text.includes(sep)) continue;
            const parts = text.split(sep);
            const done  = parts.map(p => find(norm(p), lang, depth + 1));
            return done.some(p => p !== null) ? done.map((p, i) => p ?? parts[i]).join(sep) : null;
        }
        // "Label: value"
        const c = text.match(/^([^:]{2,60}): (.+)$/s);
        if (c) {
            const label = lookup(norm(c[1]), lang);
            if (label) return `${label.replace(/:$/, '')}: ${find(norm(c[2]), lang, depth + 1) ?? c[2]}`;
        }
        return null;
    }

    // Unknown text stays as it is; the spaces around known text are kept
    const fit = (text, found) => found === null ? text : text.match(/^\s*/)[0] + found + text.match(/\s*$/)[0];

    /** Translate a plain string; returns it unchanged when unknown or in English */
    function tr(text, lang = currentLang) {
        if (lang === 'en' || typeof text !== 'string' || !/[A-Za-z]{2}|e\.g\.|\d [Lt]\b/.test(text)) return text;
        return fit(text, find(norm(text), lang));
    }

    // English for text that a script wrote with t() in the language that is being left
    const english = text => leaving && /[\u0600-\u06FF]/.test(text) ? fit(text, find(norm(text), 'en')) : text;

    // ---- Page: remember the English text so the language can be switched back ----
    const done = new WeakMap();   // text node → { en, out }
    const doneAttr = new WeakMap();

    function swap(store, key, current, write) {
        const old = store.get(key);
        const en  = old && old.out === current ? old.en : english(current);
        const out = tr(en);
        if (out !== current) write(out);
        if (out !== en) store.set(key, { en, out }); else store.delete(key);
    }

    function translateText(node) {
        if (!node.parentElement || node.parentElement.closest(SKIP)) return;
        swap(done, node, node.data, v => { node.data = v; });
    }

    function translateAttrs(el) {
        for (const a of ATTRS) {
            const v = el.getAttribute(a);
            if (!v) continue;
            let store = doneAttr.get(el);
            if (!store) doneAttr.set(el, store = new Map());
            swap(store, a, v, x => el.setAttribute(a, x));
        }
    }

    function translateTree(root) {
        if (root.nodeType === Node.TEXT_NODE) { translateText(root); return; }
        if (root.nodeType !== Node.ELEMENT_NODE) return;
        translateAttrs(root);
        root.querySelectorAll('[placeholder], [title], [aria-label]').forEach(translateAttrs);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) translateText(walker.currentNode);
    }

    /** Font and right-to-left styles for a printed page; goes last in its <head>. Empty for English. */
    function docHead(lang) {
        if (lang === 'en') return '';
        const font = lang === 'ku' ? 'Noto Sans Arabic' : 'Cairo';   // Cairo has no full Kurdish alphabet
        return `<link href="https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}:wght@400;600;700;800;900&display=swap" rel="stylesheet">
        <style>
        body{font-family:'${font}',Tahoma,Arial,sans-serif}
        body *{letter-spacing:0!important}   /* the script is joined */
        th,td{text-align:start}
        .kpi{border-right:none;border-left:1px solid #e5e9f5}.kpi:last-child{border-left:none}
        .inv-title,.rpt-title,.title{line-height:1.3}
        .co-block,.inv-numbers,.inv-nums,.notes-text,.footer-note{text-align:left}
        .co-block .co-logo{margin:0 auto 8px 0}
        </style>`;
    }

    /** Printed reports that are written in English only: translate one into lang */
    function translateDoc(html, lang) {
        if (lang === 'en') return html;
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const walker = doc.createTreeWalker(doc.documentElement, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const n = walker.currentNode;
            if (n.parentElement.closest('script, style')) continue;
            // Isolated, because 2026-01-31 after Arabic letters is drawn as 31-01-2026
            n.data = tr(n.data, lang).replace(/\d{4}-\d{2}-\d{2}/g, '\u2066$&\u2069');
        }
        doc.documentElement.lang = lang;
        doc.documentElement.dir  = 'rtl';
        doc.head.insertAdjacentHTML('beforeend', docHead(lang));
        // Columns aligned for left-to-right swap sides
        doc.querySelectorAll('[style*="text-align"]').forEach(el => {
            const side = el.style.textAlign;
            if (side === 'right') el.style.textAlign = 'left';
            else if (side === 'left') el.style.textAlign = 'right';
        });
        return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
    }

    // Browser pop-ups
    const nativeConfirm = window.confirm.bind(window);
    window.confirm = msg => nativeConfirm(tr(msg));

    // Content that scripts add or change later (tables, messages, dialogs)
    function watch() {
        new MutationObserver(list => {
            if (currentLang === 'en') return;
            for (const m of list) {
                if (m.type === 'characterData') translateText(m.target);
                else if (m.type === 'attributes') translateAttrs(m.target);
                else m.addedNodes.forEach(translateTree);
            }
        }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    }
    if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);

    /** Translate the whole page and its browser-tab title from the previous language into currentLang */
    function apply(previous) {
        leaving = previous === 'en' || previous === currentLang ? null : previous;
        translateTree(document.documentElement);
        leaving = null;
    }

    return { tr, docHead, translateDoc, apply };
})();
