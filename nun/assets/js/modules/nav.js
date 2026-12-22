// ============================================================
//  nav.js — Views, module tabs, home dashboard
// ============================================================

const allViews = document.querySelectorAll('.view');

let activeModule = 'transport'; // transport | stone

const moduleState = {
    transport: { entries: [], savedNames: [], editingId: null, reportMode: 'daily', selectedMonth: '' },
    stone:     { entries: [], savedNames: [], editingId: null, reportMode: 'daily', selectedMonth: '' },
    gasoline:  { entries: [], savedNames: [], editingId: null, reportMode: 'daily', selectedMonth: '' },
    additives: { entries: [], savedNames: [], editingId: null, reportMode: 'daily', selectedMonth: '' },
    cemet:     { entries: [], savedNames: [], editingId: null, reportMode: 'daily', selectedMonth: '' }
};

// ---- Top-level view switch ----
function showView(id) {
    allViews.forEach(v => v.classList.remove('active-view'));
    const target = document.getElementById(id);
    if (target) target.classList.add('active-view');
}

function goHome() {
    showView('home-view');
    updateSidebarNav('home-view');
    loadHomeDashboard();
}

function updateSidebarNav(target) {
    document.querySelectorAll('#main-nav li').forEach(li => li.classList.remove('active'));
    const activeLi = document.querySelector(`#main-nav li[data-target="${target}"]`);
    if (activeLi) activeLi.classList.add('active');
}


// ---- Home dashboard stats ----
async function loadHomeDashboard() {
    const promises = [
        loadModuleStats('transport'),
        loadModuleStats('stone'),
        loadModuleStats('additives'),
        loadModuleStats('cemet'),
        loadDebtSettlementStats(),
        loadContractionStats(),
        loadPurchasingStats()
    ];
    if (typeof HomeFlow !== 'undefined') promises.push(HomeFlow.load());
    // Simple gasoline (Erbil only) — only fetch if the stat element exists
    if (document.getElementById('stat-gasoline-entries')) promises.push(loadModuleStats('gasoline'));
    // Gasoline Accounting module (Baghdad + Erbil construction)
    if (typeof GasolineModule !== 'undefined') promises.push(loadGasolineAccountingStats());

    await Promise.all(promises);
    if (currentUserRole === 'admin') loadUserCount();
}

async function loadDebtSettlementStats() {
    try {
        const [debtResp, ledgerResp] = await Promise.all([
            fetch('api.php?action=get_debt_overview'),
            fetch('api.php?action=get_ledger_data')
        ]);
        const debtData   = await debtResp.json();
        const ledgerData = await ledgerResp.json();

        if (debtData.success) {
            const el = document.getElementById('stat-debt-entries');
            if (el) el.textContent = (debtData.debts || []).length;
        }
        if (ledgerData.success) {
            const entries = ledgerData.entries || [];
            const count = entries.filter(e => e.record_type === 'settlement').length;
            const el = document.getElementById('stat-settlement-entries');
            if (el) el.textContent = count;
        }
    } catch { }
}

async function loadContractionStats() {
    try {
        const resp = await fetch('api.php?action=get_contracts');
        const data = await resp.json();
        if (data.success) {
            const el = document.getElementById('stat-contraction-contracts');
            if (el) el.textContent = (data.contracts || []).length;
        }
    } catch { }
}

async function loadGasolineAccountingStats() {
    try {
        const resp = await fetch('api.php?action=get_gasoline_entries');
        const data = await resp.json();
        if (data.success) {
            const el    = document.getElementById('stat-gasoline-acct-entries');
            const elTot = document.getElementById('stat-gasoline-acct-total');
            const items = data.entries || [];
            if (el)    el.textContent    = items.length;
            if (elTot) elTot.textContent = items.reduce((s, e) => s + toIQD(parseFloat(e.total || 0), e.currency || 'IQD', parseFloat(e.exchange_rate)), 0).toLocaleString('en-US', {maximumFractionDigits:0});
        }
    } catch { }
}

async function loadPurchasingStats() {
    try {
        const resp = await fetch('api.php?action=get_purchasing_contracts');
        const data = await resp.json();
        if (data.success) {
            const el = document.getElementById('stat-purchasing-contracts');
            if (el) el.textContent = (data.contracts || []).length;
        }
    } catch { }
}

async function loadModuleStats(mod) {
    try {
        let action = 'get_data';
        let table = mod;
        if (mod === 'debt' || mod === 'settlement') {
            action = 'get_ledger_data';
        }
        
        const resp = await fetch(`api.php?action=${action}&table=${table}`);
        const data = await resp.json();
        
        if (data.success) {
            let count = 0;
            let total = 0;
            
            if (mod === 'debt' || mod === 'settlement') {
                // Ledger data has a different structure
                const entries = (data.entries || []).filter(e => e.record_type === mod);
                count = entries.length;
                total = entries.reduce((s, e) => s + (parseFloat(e.payable_amount) || parseFloat(e.amount) || 0), 0);
            } else {
                count = (data.entries || []).length;
                total = (data.entries || []).reduce((s, e) => s + (mod === 'gasoline'
                    ? parseFloat(e.litter || 0)
                    // Convert each entry with its own saved rate before adding
                    : toUSD(parseFloat(e.total || 0), e.currency || 'USD', parseFloat(e.exchange_rate))), 0);
            }

            const elCount = document.getElementById(`stat-${mod}-entries`);
            const elTotal = document.getElementById(`stat-${mod}-total`);
            if (elCount) elCount.textContent = count;
            if (elTotal) elTotal.textContent = mod === 'gasoline' ? total.toFixed(2) + ' L'
                : '$' + total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
    } catch (e) { console.error('Stats error', e); }
}


async function loadUserCount() {
    try {
        const resp = await fetch('api.php?action=get_users');
        const data = await resp.json();
        if (data.success) {
            const el = document.getElementById('stat-users-count');
            if (el) el.textContent = data.users.length;
        }
    } catch { }
}

// ---- Open a module ----
window.openModule = function (mod) {
    if (mod === 'users') { showView('users-module'); fetchUsers(); return; }

    // Contraction module has its own init
    if (mod === 'contraction') {
        showView('contraction-module');
        updateSidebarNav('contraction-module');
        if (typeof ContractionModule !== 'undefined') ContractionModule.init();
        return;
    }

    // Purchasing module has its own init
    if (mod === 'purchasing') {
        showView('purchasing-module');
        updateSidebarNav('purchasing-module');
        if (typeof PurchasingModule !== 'undefined') PurchasingModule.init();
        return;
    }

    // Gasoline Accounting module — separate from the simple gasoline module
    if (mod === 'gasoline-acct' && typeof GasolineModule !== 'undefined') {
        GasolineModule.init();
        return;
    }

    // Contraction Debt module
    if (mod === 'contraction-debt' && typeof ContractionDebtModule !== 'undefined') {
        ContractionDebtModule.init();
        return;
    }

    // Material modules with supplier company accounting (Erbil only — Baghdad has no supplier pages)
    if (['transport', 'stone', 'additives', 'cemet'].includes(mod) && typeof MaterialFinance !== 'undefined'
        && document.getElementById(`mat-${mod}-companies-view`)) {
        MaterialFinance.initWithCompanies(mod);
        return;
    }

    activeModule = mod;
    showView(mod + '-module');
    updateSidebarNav(mod + '-module');

    const exportBtn = document.getElementById('export-excel');
    if (exportBtn) exportBtn.href = `api.php?action=export_csv&table=${mod}`;

    const tabsId     = `${mod}-tabs`;
    const entryTabId = `${mod}-entry`;
    const entryTabEl = document.querySelector(`#${tabsId} [data-tab="${entryTabId}"]`);
    if (entryTabEl) entryTabEl.classList.toggle('hidden', currentUserRole === 'viewer');

    if (currentUserRole === 'viewer') {
        if (mod === 'debt' || mod === 'settlement') {
            activateModuleTab(mod, `${mod}-ledger`);
        } else {
            moduleState[mod].reportMode = 'daily';
            activateModuleTab(mod, `${mod}-daily`);
        }
    } else if (mod === 'debt') {
        fetchDebtOverview();
        return;
    } else {
        activateModuleTab(mod, entryTabId);
    }

    if (mod !== 'debt' && mod !== 'settlement') {
        fetchModuleData(mod);
    } else {
        fetchLedgerData();
    }
};

// ---- Activate a tab inside a module ----
function activateModuleTab(mod, tabId) {
    const tabsContainer = document.getElementById(`${mod}-tabs`);
    if (!tabsContainer) return;

    tabsContainer.querySelectorAll('.module-tab').forEach(t => t.classList.remove('active'));
    const tab = tabsContainer.querySelector(`[data-tab="${tabId}"]`);
    if (tab) tab.classList.add('active');

    if (mod === 'debt' || mod === 'settlement') {
        document.getElementById(`${mod}-entry`)?.classList.remove('active-tab-view');
        document.getElementById(`${mod}-ledger`)?.classList.remove('active-tab-view');
        document.getElementById(tabId)?.classList.add('active-tab-view');
        return;
    }

    const reportContainer = document.getElementById(`${mod}-report-container`);
    const entryTabId      = `${mod}-entry`;
    const financialTabId  = `${mod}-financial`;
    const financialView   = document.getElementById(financialTabId);

    // Financial Analysis tab — hide entry + reports, show financial view
    if (tabId === financialTabId) {
        document.getElementById(entryTabId)?.classList.remove('active-tab-view');
        if (reportContainer) reportContainer.classList.add('hidden');
        if (financialView) financialView.classList.add('active-tab-view');
        if (typeof MaterialFinance !== 'undefined') MaterialFinance.load(mod);
        return;
    }

    // Always hide financial view when switching away from it
    if (financialView) financialView.classList.remove('active-tab-view');

    if (tabId === entryTabId) {
        document.getElementById(entryTabId).classList.add('active-tab-view');
        if (reportContainer) reportContainer.classList.add('hidden');
    } else {
        const entryView = document.getElementById(entryTabId);
        if (entryView) entryView.classList.remove('active-tab-view');
        if (reportContainer) reportContainer.classList.remove('hidden');

        moduleState[mod].reportMode = 'reports';

        const isT      = mod === 'transport';
        const titleEl  = document.getElementById(isT ? 'report-title' : (mod === 'gasoline' ? 'gasoline-report-title' : (mod === 'cemet' ? 'cemet-report-title' : (mod === 'additives' ? 'additives-report-title' : 'stone-report-title'))));
        if (titleEl) {
            titleEl.textContent = mod === 'gasoline' ? (t('litter') || 'Total Liters') : (t('transaction_history') || 'Transaction History');
        }

        const searchEl = document.getElementById(isT ? 'search-input' : (mod === 'gasoline' ? 'gasoline-search' : (mod === 'cemet' ? 'cemet-search' : (mod === 'additives' ? 'additives-search' : 'stone-search'))));
        if (searchEl) {
            searchEl.classList.remove('hidden');
            searchEl.value = '';
        }

        renderModuleReport(mod);
    }
}

// ---- Month selector helpers (deprecated) ----

// ---- Wire up tab click events ----
['transport', 'stone', 'gasoline', 'additives', 'cemet', 'debt', 'settlement'].forEach(mod => {
    const container = document.getElementById(`${mod}-tabs`);
    if (!container) return;
    container.addEventListener('click', e => {
        const tab = e.target.closest('.module-tab');
        if (tab) activateModuleTab(mod, tab.dataset.tab);
    });
});

// ---- Wire search/name-selector inputs ----
['search-input', 'stone-search', 'gasoline-search', 'additives-search', 'cemet-search'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => renderModuleReport(activeModule));
});
['name-selector', 'stone-name-selector', 'gasoline-name-selector', 'additives-name-selector', 'cemet-name-selector'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => renderModuleReport(activeModule));
});

// ============================================================
//  Mobile navigation helpers
// ============================================================

window.openMobileDrawer = function () {
    const sidebar   = document.querySelector('.sidebar');
    const backdrop  = document.getElementById('sidebar-backdrop');
    const closeBtn  = document.getElementById('sidebar-close-btn');
    if (!sidebar) return;
    sidebar.classList.add('drawer-open');
    if (backdrop) backdrop.classList.add('open');
    if (closeBtn) closeBtn.style.display = 'flex';
    document.body.style.overflow = 'hidden';
};

window.closeMobileDrawer = function () {
    const sidebar   = document.querySelector('.sidebar');
    const backdrop  = document.getElementById('sidebar-backdrop');
    const closeBtn  = document.getElementById('sidebar-close-btn');
    if (!sidebar) return;
    sidebar.classList.remove('drawer-open');
    if (backdrop) backdrop.classList.remove('open');
    if (closeBtn) closeBtn.style.display = 'none';
    document.body.style.overflow = '';
};

// Close drawer when a nav link is tapped on mobile
document.getElementById('main-nav')?.addEventListener('click', () => {
    if (window.innerWidth <= 600) closeMobileDrawer();
});

// ---- Bottom nav active state ----
window.mobileNavTo = function (dest) {
    // Update active pill
    document.querySelectorAll('.mobile-nav-item').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById(`mob-nav-${dest}`);
    if (btn) btn.classList.add('active');

    if (dest === 'home') {
        goHome();
    } else {
        openModule(dest); // transport | stone
    }
};

// Sync bottom nav when desktop nav is used
const _origGoHome = goHome;
// Patch openModule and goHome to keep bottom nav in sync
const _origOpenModule = window.openModule;
window.openModule = function (mod) {
    _origOpenModule(mod);
    document.querySelectorAll('.mobile-nav-item').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById(`mob-nav-${mod}`);
    if (btn) btn.classList.add('active');
};

document.addEventListener('DOMContentLoaded', () => {
    loadHomeDashboard();
});
