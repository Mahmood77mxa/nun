// ============================================================
//  theme.js — Dark / Light mode toggle
// ============================================================

const THEME_KEY = 'lp_theme';

const SVG_MOON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
</svg>`;

const SVG_SUN = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1"  x2="12" y2="3"/>
    <line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22"  x2="5.64" y2="5.64"/>
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1"  y1="12" x2="3"  y2="12"/>
    <line x1="21" y1="12" x2="23" y2="12"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
    <line x1="18.36" y1="5.64"  x2="19.78" y2="4.22"/>
</svg>`;

function _applyTheme(isLight) {
    document.body.classList.toggle('light-theme', isLight);

    // Sidebar toggle button
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.innerHTML = isLight ? SVG_MOON : SVG_SUN;

    // Mobile topbar icon (if present)
    const mobBtn = document.getElementById('mob-theme-btn');
    if (mobBtn) mobBtn.innerHTML = isLight ? SVG_MOON : SVG_SUN;
}

function _toggleTheme() {
    const isLight = !document.body.classList.contains('light-theme');
    localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark');
    _applyTheme(isLight);
}

// ── Init on load ───────────────────────────────────────────
(function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const preferLight = saved
        ? saved === 'light'
        : window.matchMedia('(prefers-color-scheme: light)').matches;
    _applyTheme(preferLight);
})();

// ── Wire the sidebar toggle button ────────────────────────
const _themeBtn = document.getElementById('theme-toggle');
if (_themeBtn) _themeBtn.addEventListener('click', _toggleTheme);

// Also wire mobile topbar theme button (if exists)
const _mobThemeBtn = document.getElementById('mob-theme-btn');
if (_mobThemeBtn) _mobThemeBtn.addEventListener('click', _toggleTheme);
