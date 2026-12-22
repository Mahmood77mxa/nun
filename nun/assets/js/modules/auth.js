// ============================================================
//  auth.js — Login, logout, role permissions
// ============================================================

const loginOverlay  = document.getElementById('login-overlay');
const loginForm     = document.getElementById('login-form');
const loginError    = document.getElementById('login-error');
const appContainer  = document.getElementById('app-container');
const logoutBtn     = document.getElementById('logout-btn');
const badgeUsername = document.getElementById('badge-username');
const badgeRole     = document.getElementById('badge-role');
const loggedInInfo  = document.getElementById('logged-in-info');

let currentUserRole = 'viewer';
let currentUser     = null;

// ---- CSRF: patch fetch to auto-attach token to all non-GET requests ----
window.__csrfToken = '';
(function () {
    const _orig = window.fetch;
    window.fetch = function (url, opts) {
        opts = opts || {};
        if (opts.method && opts.method.toUpperCase() !== 'GET' && window.__csrfToken) {
            opts.headers = Object.assign({ 'X-CSRF-Token': window.__csrfToken }, opts.headers || {});
        }
        return _orig.call(this, url, opts);
    };
})();

async function initCsrf() {
    try {
        const data = await window.fetch('api.php?action=get_csrf_token').then(r => r.json());
        window.__csrfToken = data.csrf_token || '';
    } catch (e) { console.error('CSRF init', e); }
}

async function checkAuth() {
    await initCsrf();
    try {
        const resp = await fetch('api.php?action=auth_status');
        const data = await resp.json();
        if (data.logged_in) {
            currentUserRole = data.role;
            currentUser     = data.username;
            applyRolePermissions();
            appContainer.classList.remove('hidden');
            loginOverlay.classList.add('fade-out');
            loadHomeDashboard();
        } else {
            loginOverlay.classList.remove('fade-out');
            appContainer.classList.add('hidden');
        }
    } catch (e) { console.error('Auth check', e); }
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.style.display = 'none';
    const u = document.getElementById('login-username').value.trim();
    const p = document.getElementById('login-password').value;
    try {
        const resp = await fetch('api.php?action=login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: u, password: p })
        });
        const data = await resp.json();
        if (data.success) { checkAuth(); }
        else {
            loginError.textContent = t('invalid_credentials') || data.error;
            loginError.style.display = 'block';
        }
    } catch {
        loginError.textContent = t('server_error') || 'Server error';
        loginError.style.display = 'block';
    }
});

logoutBtn.addEventListener('click', async () => {
    await fetch('api.php?action=logout', { method: 'POST', body: '{}' });
    location.reload();
});

function applyRolePermissions() {
    if (badgeUsername) badgeUsername.textContent = currentUser;
    if (badgeRole)     badgeRole.textContent     = currentUserRole;
    if (loggedInInfo)  loggedInInfo.textContent  = `@${currentUser}`;
    const cardUsers = document.getElementById('card-users');
    if (currentUserRole === 'admin' && cardUsers) cardUsers.classList.remove('hidden');
}
