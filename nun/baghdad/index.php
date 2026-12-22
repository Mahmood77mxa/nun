<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Baghdad Branch — LogisticsPro</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css">
    <link rel="icon" type="image/jpeg" href="../assets/img/logo.jpg">
    <link rel="icon" type="image/jpeg" href="../assets/img/logo.jpg">
    <!-- Reuse parent assets -->
    <link rel="stylesheet" href="../assets/css/style.css?v=<?= time() ?>">
    <!-- Kurdish and Arabic: right-to-left before the page is drawn -->
    <script>
        (function (lang) {
            if (lang === 'ku' || lang === 'ar') { document.documentElement.lang = lang; document.documentElement.dir = 'rtl'; }
        })(localStorage.getItem('lang'));
    </script>
    <style>
        /* ── Baghdad Orange/Amber accent override ── */
        :root {
            --accent-color: #f97316;
            --accent-subtle: rgba(249, 115, 22, .12);
            --accent-glow: rgba(249, 115, 22, .25);
            --grad-accent: linear-gradient(135deg, #f97316 0%, #fb923c 50%, #fbbf24 100%);
        }

        body.light-theme {
            --accent-color: #ea580c;
            --accent-subtle: rgba(234, 88, 12, .1);
            --accent-glow: rgba(234, 88, 12, .2);
            --grad-accent: linear-gradient(135deg, #ea580c 0%, #f97316 100%);
        }

        /* ── Baghdad Dark Mode: Home Hero Banner ─────────────── */
        .home-greeting {
            background: linear-gradient(135deg,
                    rgba(249, 115, 22, .16) 0%,
                    rgba(251, 146, 60, .09) 55%,
                    transparent 100%);
            border: 1px solid rgba(249, 115, 22, .2);
            border-radius: 22px;
            padding: 2.25rem 2.5rem;
            position: relative;
            overflow: hidden;
            align-items: center;
            box-shadow: 0 8px 32px rgba(249, 115, 22, .1), inset 0 1px 0 rgba(255, 255, 255, .04);
        }

        .home-greeting::before {
            content: '';
            position: absolute;
            width: 340px;
            height: 340px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(249, 115, 22, .13) 0%, transparent 70%);
            top: -120px;
            right: -60px;
            pointer-events: none;
        }

        .home-greeting::after {
            content: '';
            position: absolute;
            width: 160px;
            height: 160px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(251, 191, 36, .08) 0%, transparent 70%);
            bottom: -60px;
            left: 6%;
            pointer-events: none;
        }

        /* ── Baghdad Light Mode: Orange Hero (overrides shared indigo) ── */
        body.light-theme .home-greeting {
            background: linear-gradient(135deg, #9a3412 0%, #c2410c 40%, #ea580c 75%, #f97316 100%) !important;
            box-shadow: 0 10px 40px rgba(234, 88, 12, .35) !important;
            border: none !important;
        }

        body.light-theme .home-greeting::before {
            background: rgba(255, 255, 255, .07) !important;
            width: 360px !important;
            height: 360px !important;
            top: -120px !important;
            right: -80px !important;
        }

        body.light-theme .home-greeting::after {
            background: rgba(255, 255, 255, .05) !important;
            width: 180px !important;
            height: 180px !important;
            bottom: -70px !important;
            left: 8% !important;
        }

        /* ── Sidebar: visual depth ───────────────────────────── */
        .sidebar {
            border-inline-end: 1px solid rgba(249, 115, 22, .12);
        }

        .nav-links li.active {
            background: rgba(249, 115, 22, .14);
            box-shadow: inset 3px 0 0 var(--accent-color);
        }

        body.light-theme .sidebar {
            background: rgba(255, 247, 237, .97) !important;
            border-inline-end: 1px solid rgba(234, 88, 12, .12) !important;
        }

        body.light-theme .nav-links li.active {
            background: rgba(234, 88, 12, .1) !important;
        }

        /* ---- Contraction Module Styles ---- */
        .contraction-card {
            margin-bottom: 1.25rem;
            border-radius: 14px;
            padding: 1.25rem 1.5rem;
            border: 1px solid var(--border-color);
            transition: box-shadow .2s;
        }

        .contraction-card:hover {
            box-shadow: 0 8px 32px rgba(0, 0, 0, .18);
        }

        .cc-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            flex-wrap: wrap;
            gap: .75rem;
            margin-bottom: 1rem;
        }

        .cc-title-block {
            display: flex;
            flex-direction: column;
            gap: .3rem;
        }

        .cc-company {
            margin: 0;
            font-size: 1.1rem;
            font-weight: 700;
        }

        .cc-project {
            font-size: .85rem;
            color: var(--text-secondary);
        }

        .cc-actions {
            display: flex;
            gap: .5rem;
            flex-shrink: 0;
        }

        .cc-status {
            display: inline-block;
            font-size: .68rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: .07em;
            padding: .2rem .6rem;
            border-radius: 99px;
        }

        .status-active {
            background: rgba(34, 197, 94, .15);
            color: #22c55e;
            border: 1px solid rgba(34, 197, 94, .3);
        }

        .status-completed {
            background: rgba(148, 163, 184, .15);
            color: #94a3b8;
            border: 1px solid rgba(148, 163, 184, .3);
        }

        .cc-stats-row {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
            gap: .75rem;
            margin-bottom: .75rem;
        }

        .cc-stat {
            display: flex;
            flex-direction: column;
            gap: .2rem;
            background: var(--bg-color);
            border-radius: 10px;
            padding: .65rem .85rem;
            border: 1px solid var(--border-color);
        }

        .cc-stat-label {
            font-size: .72rem;
            color: var(--text-secondary);
        }

        .cc-stat-value {
            font-size: 1rem;
            font-weight: 700;
        }

        .cc-stat-save .cc-stat-value {
            color: var(--accent-color);
        }

        .cc-footer {
            font-size: .78rem;
            color: var(--text-secondary);
            display: flex;
            gap: 1.5rem;
            flex-wrap: wrap;
            padding-top: .5rem;
            border-top: 1px solid var(--border-color);
        }

        /* Detail summary grid */
        .contraction-summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
            gap: .75rem;
        }

        .contraction-detail-header {
            padding: 1.25rem 1.5rem;
        }

        .cs-box {
            display: flex;
            flex-direction: column;
            gap: .3rem;
            background: var(--bg-color);
            border: 1px solid var(--border-color);
            border-radius: 10px;
            padding: .75rem 1rem;
        }

        .cs-label {
            font-size: .75rem;
            color: var(--text-secondary);
        }

        .cs-val {
            font-size: 1.15rem;
            font-weight: 700;
        }

        /* Preview row */
        .contraction-preview-row {
            display: flex;
            align-items: center;
            gap: 1rem;
            flex-wrap: wrap;
            margin: .75rem 0 1rem;
            padding: .85rem 1.25rem;
            background: var(--bg-color);
            border-radius: 12px;
            border: 1px solid var(--border-color);
        }

        .cp-item {
            display: flex;
            align-items: center;
            gap: .5rem;
            font-size: .9rem;
        }

        .cp-save {
            color: #4f8ef7;
        }

        .cp-pay {
            color: #22c55e;
        }

        .cp-divider {
            font-size: 1.2rem;
            color: var(--text-secondary);
            font-weight: 700;
        }

        .cp-item strong {
            font-size: 1.05rem;
        }

        /* Split cell in table */
        .split-cell {
            display: flex;
            flex-direction: column;
            gap: .2rem;
        }

        .split-save {
            color: #4f8ef7;
            font-size: .85rem;
        }

        .split-pay {
            color: #22c55e;
            font-size: .85rem;
        }

        /* Badges */
        .badge {
            display: inline-block;
            font-size: .7rem;
            font-weight: 700;
            padding: .2rem .55rem;
            border-radius: 99px;
            white-space: nowrap;
        }

        .badge-success {
            background: rgba(34, 197, 94, .15);
            color: #22c55e;
            border: 1px solid rgba(34, 197, 94, .3);
        }

        .badge-warn {
            background: rgba(245, 158, 11, .15);
            color: #f59e0b;
            border: 1px solid rgba(245, 158, 11, .3);
        }

        /* Savings status cell */
        .savings-paid {
            opacity: .75;
        }

        .savings-owed {
            font-weight: 600;
        }

        /* Baghdad badge in sidebar */
        .bgd-badge {
            display: inline-flex;
            align-items: center;
            gap: .4rem;
            background: rgba(249, 115, 22, .15);
            border: 1px solid rgba(249, 115, 22, .3);
            color: #f97316;
            border-radius: 99px;
            padding: .25rem .75rem;
            font-size: .7rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: .08em;
            margin: .5rem 1.5rem 1rem;
        }

        body.light-theme .bgd-badge {
            background: rgba(234, 88, 12, .1);
            border-color: rgba(234, 88, 12, .3);
            color: #c2410c;
        }

        /* ── Dark mode: greeting text colours ───────────────── */
        .home-greeting h1 {
            color: #fff3e8;
        }

        .home-greeting p {
            color: rgba(255, 243, 232, .62) !important;
        }

        /* ── Module cards: dark mode Baghdad refinement ──────── */
        .module-card {
            transition: transform .28s cubic-bezier(.22, 1, .36, 1),
                box-shadow .28s ease,
                border-color .28s ease;
        }

        /* Subtle orange tint on hovered card border in dark mode */
        .module-card:hover {
            box-shadow: 0 20px 54px rgba(0, 0, 0, .32), 0 0 0 1px rgba(249, 115, 22, .18);
        }

        /* ── Login overlay: Baghdad orange radial ────────────── */
        .welcome-overlay {
            background-image:
                radial-gradient(ellipse 70% 60% at 15% 15%, rgba(249, 115, 22, .16), transparent),
                radial-gradient(ellipse 50% 50% at 85% 85%, rgba(251, 191, 36, .1), transparent) !important;
        }

        body.light-theme .welcome-overlay {
            background-image:
                radial-gradient(ellipse 70% 60% at 15% 15%, rgba(234, 88, 12, .12), transparent),
                radial-gradient(ellipse 50% 50% at 85% 85%, rgba(245, 158, 11, .1), transparent) !important;
        }
    </style>
</head>

<body>

    <!-- ===================== LOGIN OVERLAY ===================== -->
    <section id="login-overlay" class="welcome-overlay">
        <div class="welcome-card glass-card">
            <div class="lang-switch" role="group" data-lang-switch></div>
            <div class="logo welcome-logo">
                <img src="../assets/img/logo.jpg" style="height:48px; width:auto; border-radius:6px; object-fit:contain;" alt="NUN">
                <span>Baghdad Branch</span>
            </div>
            <h2 data-i18n="login_title">System Login</h2>
            <p data-i18n="login_desc" style="color:var(--text-secondary);margin-bottom:1.5rem;font-size:.9rem;">Baghdad operations — enter your credentials.</p>
            <form id="login-form">
                <div class="form-group" style="text-align:start; margin-bottom:1rem;">
                    <input type="text" id="login-username" data-i18n-placeholder="username" placeholder="Username"
                        required autocomplete="off" class="search-input" style="width:100%; margin-bottom:0.75rem;">
                    <input type="password" id="login-password" data-i18n-placeholder="password" placeholder="Password"
                        required class="search-input" style="width:100%;">
                </div>
                <div id="login-error" style="color:#ef4444;font-size:0.875rem;margin-top:0.5rem;display:none;"></div>
                <button type="submit" class="btn btn-primary" style="width:100%; margin-top:1rem;" data-i18n="login_btn">Login</button>
            </form>
            <div style="margin-top:1.5rem;text-align:center;">
                <a href="../" style="font-size:.8rem;color:var(--text-secondary);text-decoration:none;opacity:.7;">← Back to Branch Selection</a>
            </div>
        </div>
    </section>

    <!-- ===================== MAIN APP ===================== -->
    <div class="app-container hidden" id="app-container">

        <!-- Sidebar -->
        <nav class="sidebar">
            <div class="logo">
                <img src="../assets/img/logo.jpg" style="height:32px; width:auto; border-radius:4px; object-fit:contain;" alt="NUN">
                <span>Baghdad</span>
            </div>
            <div class="bgd-badge"><i class="fa-solid fa-city"></i> Baghdad Branch</div>

            <!-- Language switcher (filled by lang.js) -->
            <div class="lang-switcher">
                <div class="lang-switch" role="group" data-lang-switch></div>
            </div>

            <ul class="nav-links" id="main-nav">
                <li class="active" data-target="home-view" onclick="goHome()"><i class="fa-solid fa-house"></i> <span data-i18n="home">Home</span></li>
                <li data-target="debt-module" onclick="openModule('debt')"><i class="fa-solid fa-file-invoice-dollar"></i> <span data-i18n="debt">Debt</span></li>
                <li data-target="settlement-module" onclick="openModule('settlement')"><i class="fa-solid fa-handshake"></i> <span data-i18n="settlement">Settlement</span></li>
                <li data-target="contraction-module" onclick="openModule('contraction')"><i class="fa-solid fa-building-columns"></i> <span data-i18n="contraction">Contraction</span></li>
                <li data-target="additives-module" onclick="openModule('additives')"><i class="fa-solid fa-flask-vial"></i> <span data-i18n="additives">Additives</span></li>
                <li data-target="purchasing-module" onclick="openModule('purchasing')"><i class="fa-solid fa-truck-fast" style="margin-inline-end:.4rem;"></i><span data-i18n="purchasing">Purchasing</span></li>
                <li data-target="gasoline-module" onclick="openModule('gasoline')"><i class="fa-solid fa-gas-pump" style="margin-inline-end:.4rem;"></i><span>Gasoline</span></li>
                <li data-target="gasoline-acct-module" onclick="openModule('gasoline-acct')"><i class="fa-solid fa-receipt" style="margin-inline-end:.4rem;"></i><span>Gasoline Acct.</span></li>
                <li data-target="cemet-module" onclick="openModule('cemet')"><i class="fa-solid fa-industry" style="margin-inline-end:.4rem;"></i><span>Cement</span></li>
            </ul>


            <!-- Bottom utilities -->
            <div class="sidebar-util">
                <div id="logged-in-info" style="font-size:0.8rem;color:var(--text-secondary); margin-bottom:1rem; text-align:center;"></div>
                <button id="logout-btn" class="btn btn-secondary btn-sm" style="width:100%;display:flex;align-items:center;justify-content:center;gap:.5rem;">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span data-i18n="logout_btn">Log Out</span>
                </button>
                <div style="display:flex; justify-content:center; margin-top:1rem;">
                    <button id="theme-toggle" class="theme-toggle-btn" title="Toggle Light/Dark Mode"></button>
                </div>
            </div>
            <!-- Close button (mobile only) -->
            <button id="sidebar-close-btn" onclick="closeMobileDrawer()" style="display:none;position:absolute;top:1rem;inset-inline-end:1rem;background:var(--bg-elevated);border:1.5px solid var(--border-color);border-radius:8px;width:34px;height:34px;cursor:pointer;color:var(--text-primary);align-items:center;justify-content:center;font-size:1.1rem;">✕</button>
        </nav>

        <!-- Sidebar backdrop (mobile) -->
        <div class="sidebar-backdrop" id="sidebar-backdrop" onclick="closeMobileDrawer()"></div>

        <!-- Main Content -->
        <main class="main-content">

            <!-- Mobile Topbar -->
            <div class="mobile-topbar" id="mobile-topbar">
                <span class="mobile-topbar-logo">
                    <img src="../assets/img/logo.jpg" style="height:24px; width:auto; border-radius:4px; vertical-align:middle; margin-inline-end:6px; object-fit:contain;" alt="NUN">Baghdad
                </span>
                <div style="display:flex;align-items:center;gap:.45rem;">
                    <span class="mobile-menu-btn lang-globe" title="Language" style="width:36px;height:36px;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10" />
                            <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                        </svg>
                        <select data-lang-switch></select>
                    </span>
                    <button id="mob-theme-btn" class="mobile-menu-btn" title="Toggle theme" style="width:36px;height:36px;"></button>
                    <button class="mobile-menu-btn" title="Log Out" onclick="document.getElementById('logout-btn').click()" style="width:36px;height:36px;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                    </button>
                    <button class="mobile-menu-btn" id="mobile-menu-btn" onclick="openMobileDrawer()" aria-label="Open menu">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                            <path d="M3 6h18M3 12h18M3 18h18" />
                        </svg>
                    </button>
                </div>
            </div>

            <!-- ===== VIEW: HOME DASHBOARD ===== -->
            <section id="home-view" class="view active-view">
                <div class="home-view">
                    <div class="home-greeting">
                        <div>
                            <h1 id="home-greeting-text" data-i18n="welcome_back">Welcome back</h1>
                            <p data-i18n="home_desc" style="color:var(--text-secondary);margin:.3rem 0 0;font-size:.9rem;">Select a module below to get started.</p>
                        </div>
                        <div>
                            <span class="user-badge">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <circle cx="12" cy="8" r="4" />
                                    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                                </svg>
                                <span id="badge-username">—</span>
                                <span class="role-pill" id="badge-role">viewer</span>
                            </span>
                        </div>
                    </div>
                    <!-- Money flow chart (home-flow.js) -->
                    <div id="home-flow"></div>


                    <!-- Module Cards -->
                    <div>
                        <div class="section-label" data-i18n="modules_label">Modules</div>
                        <div class="modules-grid">
                            <!-- Transport -->
                            <div class="module-card mc-transport" onclick="openModule('transport')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-truck"></i></div>
                                <h2 data-i18n="general_transport">Sand</h2>
                                <p data-i18n="transport_card_desc">Manage Baghdad transport deliveries, invoices, and reports.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat">
                                        <span id="stat-transport-entries">—</span>
                                        <span data-i18n="entries">Entries</span>
                                    </div>
                                    <div class="mc-stat">
                                        <span id="stat-transport-total">—</span>
                                        <span data-i18n="total_revenue">Revenue</span>
                                    </div>
                                </div>
                            </div>
                            <!-- Stone -->
                            <div class="module-card mc-stone" onclick="openModule('stone')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-cubes"></i></div>
                                <h2 data-i18n="crushed_stone">Crushed Stone</h2>
                                <p data-i18n="stone_card_desc">Record stone deliveries, quantities, and pricing for Baghdad.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat">
                                        <span id="stat-stone-entries">—</span>
                                        <span data-i18n="entries">Entries</span>
                                    </div>
                                    <div class="mc-stat">
                                        <span id="stat-stone-total">—</span>
                                        <span data-i18n="total_revenue">Revenue</span>
                                    </div>
                                </div>
                            </div>
                            <!-- Users (admin only) -->
                            <div class="module-card mc-users hidden" id="card-users" onclick="openModule('users')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-users"></i></div>
                                <h2 data-i18n="user_management">User Management</h2>
                                <p data-i18n="user_management_desc">Manage Baghdad branch user accounts and permissions.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat">
                                        <span id="stat-users-count">—</span>
                                        <span data-i18n="users_label">Users</span>
                                    </div>
                                </div>
                            </div>
                            <!-- Debt Card -->
                            <div class="module-card mc-debt" id="card-debt" onclick="openModule('debt')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-file-invoice-dollar"></i></div>
                                <h2 data-i18n="debt">Debt</h2>
                                <p data-i18n="debt_card_desc">Track outstanding debts for Baghdad company/clients.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-debt-entries">—</span><span data-i18n="entries">Entries</span></div>
                                </div>
                            </div>
                            <!-- Settlement Card -->
                            <div class="module-card mc-settlement" id="card-settlement" onclick="openModule('settlement')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-handshake"></i></div>
                                <h2 data-i18n="settlement">Settlement</h2>
                                <p data-i18n="settlement_card_desc">Manage Baghdad financial settlements and payments.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-settlement-entries">—</span><span data-i18n="entries">Entries</span></div>
                                </div>
                            </div>
                            <!-- Contraction Card -->
                            <div class="module-card mc-contraction" id="card-contraction" onclick="openModule('contraction')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-building-columns"></i></div>
                                <h2 data-i18n="contraction">Contraction</h2>
                                <p data-i18n="contraction_card_desc">Concrete project contracts — track monthly 30% savings &amp; 70% payable splits per building project.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-contraction-contracts">—</span><span data-i18n="entries">Contracts</span></div>
                                </div>
                            </div>
                            <!-- Additives Card -->
                            <div class="module-card mc-additives" id="card-additives" onclick="openModule('additives')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-flask-vial"></i></div>
                                <h2 data-i18n="additives">Additives</h2>
                                <p data-i18n="additives_card_desc">Manage additives deliveries, quantity in tons, revenue, and transporter details.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-additives-entries">—</span><span data-i18n="entries">Entries</span></div>
                                    <div class="mc-stat"><span id="stat-additives-total">$0.00</span><span data-i18n="total_revenue">Total Revenue</span></div>
                                </div>
                            </div>

                            <!-- Purchasing Card -->
                            <div class="module-card mc-purchasing" id="card-purchasing" onclick="openModule('purchasing')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-truck-fast"></i></div>
                                <h2 data-i18n="purchasing">Purchasing</h2>
                                <p data-i18n="purchasing_card_desc">Cement &amp; material purchasing contracts — track 70% upfront payments and 30% debt withheld for suppliers.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-purchasing-contracts">—</span><span data-i18n="entries">Contracts</span></div>
                                </div>
                            </div>

                            <!-- Gasoline Card -->
                            <div class="module-card mc-gasoline" id="card-gasoline" onclick="openModule('gasoline')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-gas-pump"></i></div>
                                <h2>Gasoline</h2>
                                <p>Track gasoline usage by plate/name — daily liters, invoices, and reports.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-gasoline-entries">—</span><span>Entries</span></div>
                                    <div class="mc-stat"><span id="stat-gasoline-total">0.00</span><span>Total Liters</span></div>
                                </div>
                            </div>
                            <!-- Gasoline Accounting Card -->
                            <div class="module-card mc-gasoline-acct" id="card-gasoline-acct" onclick="openModule('gasoline-acct')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-gas-pump"></i></div>
                                <h2>Gasoline Accounting</h2>
                                <p>Track gasoline deliveries — barrel pricing, payment records, and company financial files.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-gasoline-acct-entries">—</span><span>Entries</span></div>
                                    <div class="mc-stat"><span id="stat-gasoline-acct-total">—</span><span>Total IQD</span></div>
                                </div>
                            </div>
                            <!-- Cement Card -->
                            <div class="module-card mc-cemet" id="card-cemet" onclick="openModule('cemet')">
                                <div class="mc-glow"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon"><i class="fa-solid fa-industry"></i></div>
                                <h2>Cement</h2>
                                <p>Manage cement deliveries — quantity, pricing, transporter details and financial payment analysis.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-cemet-entries">—</span><span>Entries</span></div>
                                    <div class="mc-stat"><span id="stat-cemet-total">$0.00</span><span>Total Revenue</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: GASOLINE (simple) ===== -->
            <section id="gasoline-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span>Back</span>
                    </button>
                    <h2><i class="fa-solid fa-gas-pump"></i> Gasoline</h2>
                </div>

                <div class="module-tabs" id="gasoline-tabs">
                    <div class="module-tab active" data-tab="gasoline-entry">New Entry</div>
                    <div class="module-tab" data-tab="gasoline-reports">Reports</div>
                </div>

                <div id="gasoline-entry" class="module-tab-view active-tab-view">
                    <div class="card glass-card">
                        <form id="gasoline-entry-form" class="data-form">
                            <input type="hidden" id="gasoline-id">
                            <div class="form-grid">
                                <div class="form-group"><label>Date</label><input type="date" id="gasoline-date" required></div>
                                <div class="form-group position-relative">
                                    <label>Plate / Name</label>
                                    <input type="text" id="gasoline-name" placeholder="Enter plate or name" required autocomplete="off">
                                    <ul id="gasoline-name-suggestions" class="suggestions-list hidden"></ul>
                                </div>
                                <div class="form-group"><label>Liter</label><input type="number" step="0.01" min="0" id="gasoline-litter" placeholder="0.00" required></div>
                                <div class="form-group"><label>Invoice Number</label><input type="text" id="gasoline-invoice" placeholder="#INV-000"></div>
                                <div class="form-group"><label>Note</label><input type="text" id="gasoline-note" placeholder="Optional note"></div>
                            </div>
                            <div class="form-actions">
                                <div></div>
                                <button type="submit" class="btn btn-primary" id="gasoline-submit-btn">Save Entry</button>
                            </div>
                        </form>
                    </div>
                </div>

                <div id="gasoline-reports" class="module-tab-view"></div>

                <div id="gasoline-report-container" class="hidden">
                    <div class="stats-grid">
                        <div class="stat-card glass-card">
                            <div class="stat-info">
                                <h3>Total Liters</h3>
                                <p class="stat-value" id="gasoline-report-total">0.00</p>
                                <span class="stat-qty" id="gasoline-report-count">0 entries</span>
                            </div>
                        </div>
                    </div>
                    <div class="search-container mt-4" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                        <input type="text" id="gasoline-search" class="search-input" placeholder="Search..." autocomplete="off" style="flex:1;min-width:200px;">
                        <input type="date" id="gasoline-date-from" class="search-input" onchange="renderModuleReport('gasoline')" style="width:auto;">
                        <span style="color:var(--text-secondary)">to</span>
                        <input type="date" id="gasoline-date-to" class="search-input" onchange="renderModuleReport('gasoline')" style="width:auto;">
                    </div>
                    <div class="recent-entries glass-card mt-4">
                        <div class="card-header">
                            <h2>Transaction History</h2>
                            <div class="dashboard-actions">
                                <button class="btn btn-secondary btn-sm" onclick="printReport('gasoline')"><i class="fa-solid fa-print"></i> Print Report</button>
                                <a href="api.php?action=export_csv&table=gasoline" class="btn btn-primary btn-sm">Export to Excel</a>
                            </div>
                        </div>
                        <div class="table-responsive">
                            <table id="gasoline-entries-table">
                                <thead id="gasoline-table-head">
                                    <tr>
                                        <th>Date</th>
                                        <th>Plate / Name</th>
                                        <th>Liter</th>
                                        <th>Invoice</th>
                                        <th>Note</th>
                                        <th style="text-align:right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: TRANSPORT ===== -->
            <section id="transport-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-truck"></i> Sand — Baghdad</h2>
                </div>

                <!-- Tabs -->
                <div class="module-tabs" id="transport-tabs">
                    <div class="module-tab active" data-tab="transport-entry">New Entry</div>
                    <div class="module-tab" data-tab="transport-reports">Reports</div>
                </div>

                <!-- Entry Form Tab -->
                <div id="transport-entry" class="module-tab-view active-tab-view">
                    <div class="glass-card">
                        <form id="entry-form">
                            <div class="form-grid">
                                <div class="form-group">
                                    <label>Date</label>
                                    <input type="date" id="date" required>
                                </div>
                                <div class="form-group">
                                    <label>Invoice #</label>
                                    <input type="text" id="invoice" required autocomplete="off">
                                </div>
                                <div class="form-group position-relative">
                                    <label>Client Name</label>
                                    <input type="text" id="name" required autocomplete="off">
                                    <ul class="suggestions-list hidden" id="name-suggestions"></ul>
                                </div>
                                <div class="form-group">
                                    <label>Company</label>
                                    <input type="text" id="company" autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label>Transporter</label>
                                    <input type="text" id="transporter_name" required autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label>Transporter Price (Optional, per unit)</label>
                                    <input type="number" id="transporter_price" step="0.01" min="0" placeholder="0.00">
                                </div>
                                <div class="form-group">
                                    <label>Plate No.</label>
                                    <input type="text" id="plate_no" autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label>Location</label>
                                    <input type="text" id="location" autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label>Quantity (tons)</label>
                                    <input type="number" id="quantity" step="0.01" min="0" required>
                                    <div class="dim-calc-toggle" id="dim-calc-toggle-t" onclick="toggleDimCalc('t')"><i class="fa-solid fa-ruler-combined"></i> Dimension Calc</div>
                                    <div class="dim-calc-panel hidden" id="dim-calc-panel-t">
                                        <div class="dim-row">
                                            <div class="dim-field"><label>L (m)</label><input type="number" id="dim-l-t" step="0.01" min="0" placeholder="0.00" oninput="calcDim('t')"></div>
                                            <div class="dim-x">×</div>
                                            <div class="dim-field"><label>W (m)</label><input type="number" id="dim-w-t" step="0.01" min="0" placeholder="0.00" oninput="calcDim('t')"></div>
                                        </div>
                                        <button type="button" class="btn btn-secondary btn-sm dim-use-btn" onclick="useDimResult('t')">Use Result</button>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label>Price</label>
                                    <div class="price-currency-row">
                                        <input type="number" id="price" step="0.01" min="0" required>
                                        <select id="currency" class="currency-select">
                                            <option value="USD">USD $</option>
                                            <option value="IQD">IQD د.ع</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label>Exchange Rate (Optional)</label>
                                    <input type="number" id="entry-exchange-rate" step="0.01" min="1" placeholder="e.g. 1540">
                                </div>
                                <div class="form-group">
                                    <label>Note (Optional)</label>
                                    <input type="text" id="note" placeholder="Optional note">
                                </div>
                            </div>
                            <div class="form-actions">
                                <div class="total-preview">
                                    Total: <strong id="total-preview">$0.00</strong>
                                    <span class="preview-alt" id="preview-alt"></span>
                                </div>
                                <button type="submit" class="btn btn-primary" id="submit-btn-entry">Save Entry</button>
                            </div>
                        </form>
                    </div>
                </div>

                <!-- Report tab placeholders -->
                <div id="transport-reports" class="module-tab-view"></div>

                <!-- Shared Report Container -->
                <div id="transport-report-container" class="hidden">
                    <div class="stats-grid">
                        <div class="stat-card glass-card">
                            <div class="stat-icon" style="background:var(--accent-subtle);color:var(--accent-color);flex-shrink:0;"><i class="fa-solid fa-dollar-sign"></i></div>
                            <div class="stat-info">
                                <h3 id="report-title">Total Revenue</h3>
                                <p class="stat-value" id="report-total">$0.00</p>
                                <span class="stat-qty">USD</span>
                            </div>
                        </div>
                        <div class="stat-card glass-card sc-iqd">
                            <div class="stat-icon" style="background:rgba(245,158,11,.15);color:#f59e0b;flex-shrink:0;"><i class="fa-solid fa-coins"></i></div>
                            <div class="stat-info">
                                <h3>IQD Equivalent</h3>
                                <p class="stat-value-iqd" id="report-total-iqd">0 IQD</p>
                                <span class="stat-qty">Iraqi Dinar</span>
                            </div>
                        </div>
                        <div class="stat-card glass-card sc-qty">
                            <div class="stat-icon" style="background:rgba(16,185,129,.15);color:#10b981;flex-shrink:0;"><i class="fa-solid fa-weight-scale"></i></div>
                            <div class="stat-info">
                                <h3>Total Quantity</h3>
                                <p class="stat-value-qty" id="report-qty">0 tons</p>
                                <span class="stat-qty">tons</span>
                            </div>
                        </div>
                    </div>
                    <div class="search-container mt-4" style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
                        <input type="text" id="search-input" class="search-input" placeholder="Search..." autocomplete="off" style="flex:1; min-width:200px;">
                        <input type="date" id="transport-date-from" class="search-input" onchange="renderModuleReport('transport')" style="width:auto;">
                        <span style="color:var(--text-secondary)">to</span>
                        <input type="date" id="transport-date-to" class="search-input" onchange="renderModuleReport('transport')" style="width:auto;">
                    </div>
                    <div class="recent-entries glass-card mt-4">
                        <div class="card-header">
                            <h2 id="table-title">Entries</h2>
                            <div class="dashboard-actions">
                                <button id="print-report" class="btn btn-secondary btn-sm" onclick="printReport('transport')"><i class="fa-solid fa-print"></i> Print Report</button>
                                <a href="api.php?action=export_csv&table=transport" class="btn btn-primary btn-sm" id="export-excel">Export CSV</a>
                            </div>
                        </div>
                        <div class="table-responsive">
                            <table id="entries-table">
                                <thead id="table-head">
                                    <tr></tr>
                                </thead>
                                <tbody></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: CRUSHED STONE ===== -->
            <section id="stone-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-cubes"></i> Crushed Stone — Baghdad</h2>
                </div>

                <!-- Tabs -->
                <div class="module-tabs" id="stone-tabs">
                    <div class="module-tab active" data-tab="stone-entry">New Entry</div>
                    <div class="module-tab" data-tab="stone-reports">Reports</div>
                </div>

                <!-- Entry Form Tab -->
                <div id="stone-entry" class="module-tab-view active-tab-view">
                    <div class="glass-card">
                        <form id="stone-form">
                            <div class="form-grid">
                                <div class="form-group">
                                    <label>Date</label>
                                    <input type="date" id="stone-date" required>
                                </div>
                                <div class="form-group">
                                    <label>Invoice #</label>
                                    <input type="text" id="stone-invoice" required autocomplete="off">
                                </div>
                                <div class="form-group position-relative">
                                    <label>Client Name</label>
                                    <input type="text" id="stone-name" required autocomplete="off">
                                    <ul class="suggestions-list hidden" id="stone-name-suggestions"></ul>
                                </div>
                                <div class="form-group">
                                    <label>Company</label>
                                    <input type="text" id="stone-company" autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label>Transporter</label>
                                    <input type="text" id="stone-transporter" required autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label>Transporter Price (Optional, per unit)</label>
                                    <input type="number" id="stone-transporter-price" step="0.01" min="0" placeholder="0.00">
                                </div>
                                <div class="form-group">
                                    <label>Plate No.</label>
                                    <input type="text" id="stone-plate" autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label>Location</label>
                                    <input type="text" id="stone-location" autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label>Quantity (meters)</label>
                                    <input type="number" id="stone-quantity" step="0.01" min="0" required>
                                    <div class="dim-calc-toggle" id="dim-calc-toggle-s" onclick="toggleDimCalc('s')"><i class="fa-solid fa-ruler-combined"></i> Dimension Calc</div>
                                    <div class="dim-calc-panel hidden" id="dim-calc-panel-s">
                                        <div class="dim-row">
                                            <div class="dim-field"><label>L (m)</label><input type="number" id="dim-l-s" step="0.01" min="0" placeholder="0.00" oninput="calcDim('s')"></div>
                                            <div class="dim-x">×</div>
                                            <div class="dim-field"><label>W (m)</label><input type="number" id="dim-w-s" step="0.01" min="0" placeholder="0.00" oninput="calcDim('s')"></div>
                                        </div>
                                        <button type="button" class="btn btn-secondary btn-sm dim-use-btn" onclick="useDimResult('s')">Use Result</button>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label>Price</label>
                                    <div class="price-currency-row">
                                        <input type="number" id="stone-price" step="0.01" min="0" required>
                                        <select id="stone-currency" class="currency-select">
                                            <option value="USD">USD $</option>
                                            <option value="IQD">IQD د.ع</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label>Exchange Rate (Optional)</label>
                                    <input type="number" id="stone-exchange-rate" step="0.01" min="1" placeholder="e.g. 1540">
                                </div>
                                <div class="form-group">
                                    <label>Note (Optional)</label>
                                    <input type="text" id="stone-note" placeholder="Optional note">
                                </div>
                            </div>
                            <div class="form-actions">
                                <div class="total-preview">
                                    Total: <strong id="stone-total-preview">$0.00</strong>
                                    <span class="preview-alt" id="stone-preview-alt"></span>
                                </div>
                                <button type="submit" class="btn btn-primary" id="stone-submit-btn">Save Entry</button>
                            </div>
                        </form>
                    </div>
                </div>

                <div id="stone-reports" class="module-tab-view"></div>

                <div id="stone-report-container" class="hidden">
                    <div class="stats-grid">
                        <div class="stat-card glass-card">
                            <div class="stat-icon" style="background:var(--accent-subtle);color:var(--accent-color);flex-shrink:0;"><i class="fa-solid fa-dollar-sign"></i></div>
                            <div class="stat-info">
                                <h3 id="stone-report-title">Total Revenue</h3>
                                <p class="stat-value" id="stone-report-total">$0.00</p>
                                <span class="stat-qty">USD</span>
                            </div>
                        </div>
                        <div class="stat-card glass-card sc-iqd">
                            <div class="stat-icon" style="background:rgba(245,158,11,.15);color:#f59e0b;flex-shrink:0;"><i class="fa-solid fa-coins"></i></div>
                            <div class="stat-info">
                                <h3>IQD Equivalent</h3>
                                <p class="stat-value-iqd" id="stone-report-total-iqd">0 IQD</p>
                                <span class="stat-qty">Iraqi Dinar</span>
                            </div>
                        </div>
                        <div class="stat-card glass-card sc-qty">
                            <div class="stat-icon" style="background:rgba(16,185,129,.15);color:#10b981;flex-shrink:0;"><i class="fa-solid fa-weight-scale"></i></div>
                            <div class="stat-info">
                                <h3>Total Quantity</h3>
                                <p class="stat-value-qty" id="stone-report-qty">0 tons</p>
                                <span class="stat-qty">tons</span>
                            </div>
                        </div>
                    </div>
                    <div class="search-container mt-4" style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
                        <input type="text" id="stone-search" class="search-input" placeholder="Search..." autocomplete="off" style="flex:1; min-width:200px;">
                        <input type="date" id="stone-date-from" class="search-input" onchange="renderModuleReport('stone')" style="width:auto;">
                        <span style="color:var(--text-secondary)">to</span>
                        <input type="date" id="stone-date-to" class="search-input" onchange="renderModuleReport('stone')" style="width:auto;">
                    </div>
                    <div class="recent-entries glass-card mt-4">
                        <div class="card-header">
                            <h2>Entries</h2>
                            <div class="dashboard-actions">
                                <button class="btn btn-secondary btn-sm" onclick="printReport('stone')"><i class="fa-solid fa-print"></i> Print Report</button>
                                <a href="api.php?action=export_csv&table=stone" class="btn btn-primary btn-sm">Export CSV</a>
                            </div>
                        </div>
                        <div class="table-responsive">
                            <table id="stone-entries-table">
                                <thead id="stone-table-head">
                                    <tr></tr>
                                </thead>
                                <tbody></tbody>
                            </table>

                            <!-- Purchasing Card -->
                            <div class="module-card" style="background:linear-gradient(135deg,rgba(16,185,129,.12),rgba(5,150,105,.06));border:1px solid rgba(16,185,129,.25);" onclick="openModule('purchasing')">
                                <div class="mc-glow" style="background:radial-gradient(circle at 30% 30%,rgba(16,185,129,.3),transparent 65%);"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon" style="color:#10b981;"><i class="fa-solid fa-truck-fast"></i></div>
                                <h2 data-i18n="purchasing">Purchasing</h2>
                                <p>Cement & material purchasing contracts — track 70% upfront payments and 30% debt withheld for suppliers.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-purchasing-contracts">—</span><span>Contracts</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: DEBT ===== -->
            <section id="debt-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-file-invoice-dollar"></i> Debt Ledger — Baghdad</h2>
                </div>
                <div class="search-container mt-4" style="position:relative;">
                    <input type="text" id="debt-ledger-search" class="search-input" placeholder="Search and select a company/client name to view data..." autocomplete="off">
                    <ul id="debt-ledger-suggestions" class="suggestions-list hidden"></ul>
                </div>
                <div id="debt-ledger-actions" class="mt-4 hidden" style="display:flex; gap:10px;">
                    <button class="btn btn-secondary" onclick="exportLedgerExcel('debt')"><i class="fa-solid fa-chart-line"></i> Export to Excel</button>
                    <button class="btn btn-primary" onclick="printLedgerInvoice('debt')"><i class="fa-solid fa-print"></i> Print Invoice</button>
                </div>
                <div class="stats-grid mt-4 hidden" id="debt-balance-container">
                    <div class="stat-card glass-card">
                        <div class="stat-info">
                            <h3>Remaining Balance</h3>
                            <p class="stat-value" id="debt-balance-total">$0.00</p>
                        </div>
                    </div>
                </div>
                <div class="recent-entries glass-card mt-4">
                    <div class="table-responsive">
                        <table id="debt-entries-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Invoice</th>
                                    <th>Name</th>
                                    <th>Type</th>
                                    <th>Total</th>
                                    <th>Save 30%</th>
                                    <th>Debt 70%</th>
                                    <th>Note</th>
                                    <th style="text-align:right">Actions</th>
                                </tr>
                            </thead>
                            <tbody></tbody>
                        </table>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: SETTLEMENT ===== -->
            <section id="settlement-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-handshake"></i> Settlement — Baghdad</h2>
                </div>
                <div class="module-tabs" id="settlement-tabs">
                    <div class="module-tab active" data-tab="settlement-entry">New Payment</div>
                    <div class="module-tab" data-tab="settlement-ledger">Ledger</div>
                </div>
                <div id="settlement-entry" class="module-tab-view active-tab-view">
                    <div class="glass-card">
                        <form id="settlement-entry-form">
                            <input type="hidden" id="settlement-record-type" value="settlement">
                            <div class="form-grid">
                                <div class="form-group"><label>Date</label><input type="date" id="settlement-date" required></div>
                                <div class="form-group position-relative">
                                    <label>Company/Name</label><input type="text" id="settlement-name" required autocomplete="off">
                                    <ul id="settlement-name-suggestions" class="suggestions-list hidden"></ul>
                                </div>
                                <div class="form-group">
                                    <label>Amount Paid</label>
                                    <div class="price-currency-row">
                                        <input type="number" id="settlement-amount" step="0.01" min="0" required>
                                        <select id="settlement-currency" class="currency-select">
                                            <option value="USD">USD $</option>
                                            <option value="IQD">IQD د.ع</option>
                                        </select>
                                    </div>
                                    <div id="settlement-balance-preview" style="font-size:0.85rem; padding-top:0.5rem; color:var(--accent-color); font-weight:600;"></div>
                                </div>
                                <div class="form-group"><label>Exchange Rate (Opt)</label><input type="number" id="settlement-exchange-rate" step="0.01"></div>
                                <div class="form-group"><label>Receipt #</label><input type="text" id="settlement-invoice"></div>
                                <div class="form-group"><label>Note</label><input type="text" id="settlement-note"></div>
                            </div>
                            <div class="form-actions">
                                <div></div><button type="submit" class="btn btn-primary" id="settlement-submit-btn">Save Payment</button>
                            </div>
                        </form>
                    </div>
                </div>
                <div id="settlement-ledger" class="module-tab-view">
                    <div class="search-container mt-4" style="position:relative;">
                        <input type="text" id="settlement-ledger-search" class="search-input" placeholder="Search and select a company/client name to view data..." autocomplete="off">
                        <ul id="settlement-ledger-suggestions" class="suggestions-list hidden"></ul>
                    </div>
                    <div id="settlement-ledger-actions" class="mt-4 hidden" style="display:flex; gap:10px;">
                        <button class="btn btn-secondary" onclick="exportLedgerExcel('settlement')"><i class="fa-solid fa-chart-line"></i> Export to Excel</button>
                        <button class="btn btn-primary" onclick="printLedgerInvoice('settlement')"><i class="fa-solid fa-print"></i> Print Invoice</button>
                    </div>
                    <div class="stats-grid mt-4 hidden" id="settlement-balance-container">
                        <div class="stat-card glass-card">
                            <div class="stat-info">
                                <h3>Remaining Balance</h3>
                                <p class="stat-value" id="settlement-balance-total">$0.00</p>
                            </div>
                        </div>
                    </div>
                    <div class="recent-entries glass-card mt-4">
                        <div class="table-responsive">
                            <table id="settlement-entries-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Invoice</th>
                                        <th>Name</th>
                                        <th>Type</th>
                                        <th>Total</th>
                                        <th>Save 30%</th>
                                        <th>Debt 70%</th>
                                        <th>Note</th>
                                        <th style="text-align:right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: CONTRACTION ===== -->
            <section id="contraction-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-building-columns" style="margin-inline-end:.5rem;color:#f59e0b;"></i>Contraction Debt — Baghdad</h2>
                </div>

                <!-- Contracts List View -->
                <div id="contraction-contracts-view">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
                        <h3 style="margin:0;font-size:1rem;color:var(--text-secondary);">Your Contracts</h3>
                        <button class="btn btn-primary btn-sm" onclick="document.getElementById('new-contract-panel').classList.toggle('hidden')">
                            <i class="fa-solid fa-plus"></i> New Contract
                        </button>
                    </div>

                    <!-- New Contract Form -->
                    <div id="new-contract-panel" class="card glass-card hidden" style="margin-bottom:1.5rem;">
                        <div style="padding:1.25rem 1.5rem;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;">
                            <h3 style="margin:0;font-size:1rem;"><i class="fa-solid fa-file-contract"></i> New Construction Contract</h3>
                            <button class="btn btn-secondary btn-sm" onclick="document.getElementById('new-contract-panel').classList.add('hidden')"><i class="fa-solid fa-times"></i></button>
                        </div>
                        <form id="new-contract-form" class="data-form" onsubmit="event.preventDefault();ContractionModule.saveContract();">
                            <div class="form-grid">
                                <div class="form-group"><label><i class="fa-solid fa-building"></i> Company Name *</label><input type="text" id="nc-company" placeholder="e.g. Al-Tamimi Construction" required autocomplete="off"></div>
                                <div class="form-group"><label><i class="fa-solid fa-hard-hat"></i> Project Name</label><input type="text" id="nc-project" placeholder="e.g. Tower Block A"></div>
                                <div class="form-group"><label><i class="fa-solid fa-calendar-day"></i> Start Date</label><input type="date" id="nc-start-date"></div>
                                <div class="form-group">
                                    <label><i class="fa-solid fa-money-bill-wave"></i> Currency</label>
                                    <select id="nc-currency" class="currency-select">
                                        <option value="IQD">IQD ع.د</option>
                                        <option value="USD">$ USD</option>
                                    </select>
                                </div>
                                <div class="form-group"><label>Exchange Rate (Optional)</label><input type="number" id="nc-exchange-rate" step="0.01" min="1" placeholder="e.g. 1480"></div>
                                <div class="form-group"><label><i class="fa-solid fa-note-sticky"></i> Note (Optional)</label><input type="text" id="nc-note" placeholder="Optional description"></div>
                            </div>
                            <div class="form-actions">
                                <div></div><button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Create Contract</button>
                            </div>
                        </form>
                    </div>

                    <div id="contraction-contracts-list"></div>
                </div>

                <!-- Contract Detail View -->
                <div id="contraction-detail-view" class="hidden">

                    <!-- Summary Header -->
                    <div class="contraction-detail-header glass-card" style="margin-bottom:1rem;">
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:1rem;">
                            <div>
                                <button class="btn btn-secondary btn-sm" onclick="ContractionModule.backToContracts()" style="margin-bottom:.75rem;"><i class="fa-solid fa-arrow-left"></i> All Contracts</button>
                                <h2 id="cc-detail-company" style="margin:0;font-size:1.25rem;"></h2>
                                <p id="cc-detail-project" style="color:var(--text-secondary);margin:.25rem 0 0;font-size:.9rem;"></p>
                                <span id="cc-detail-split" style="font-size:.8rem;color:var(--accent-color);font-weight:600;"></span>
                            </div>
                            <div style="display:flex;gap:.5rem;">
                                <button class="btn btn-secondary btn-sm" onclick="ContractionModule.printReport()"><i class="fa-solid fa-print"></i> Print Report</button>
                            </div>
                        </div>
                        <!-- 6-box summary matching Excel ALL sheet -->
                        <div class="contraction-summary-grid" style="margin-top:1.25rem;">
                            <div class="cs-box">
                                <span class="cs-label"><i class="fa-solid fa-money-bill-wave"></i> Total Billed (مجموع المبلغ)</span>
                                <span class="cs-val" id="cc-total-billed">0 IQD</span>
                            </div>
                            <div class="cs-box">
                                <span class="cs-label"><i class="fa-solid fa-cubes"></i> Total m³ (الكمية)</span>
                                <span class="cs-val" id="cc-total-m3">0.0 m³</span>
                            </div>
                            <div class="cs-box" style="border-color:rgba(79,142,247,.3);background:rgba(79,142,247,.07);">
                                <span class="cs-label"><i class="fa-solid fa-hand-holding-dollar" style="color:#4f8ef7;"></i> Upfront Paid (٪30)</span>
                                <span class="cs-val" id="cc-total-upfront" style="color:#4f8ef7;">0 IQD</span>
                            </div>
                            <div class="cs-box" style="border-color:rgba(239,68,68,.35);background:rgba(239,68,68,.08);">
                                <span class="cs-label"><i class="fa-solid fa-clock" style="color:#ef4444;"></i> Total Debt to Us (٪70)</span>
                                <span class="cs-val" id="cc-total-debt" style="color:#ef4444;">0 IQD</span>
                            </div>
                            <div class="cs-box" style="border-color:rgba(34,197,94,.3);background:rgba(34,197,94,.07);">
                                <span class="cs-label"><i class="fa-solid fa-check-double" style="color:#22c55e;"></i> Payments Received (الواصل)</span>
                                <span class="cs-val" id="cc-total-paid" style="color:#22c55e;">0 IQD</span>
                            </div>
                            <div class="cs-box" style="border-color:rgba(239,68,68,.5);background:rgba(239,68,68,.15);">
                                <span class="cs-label"><i class="fa-solid fa-triangle-exclamation" style="color:#dc2626;"></i> Remaining Debt (باقی)</span>
                                <span class="cs-val" id="cc-remaining-debt" style="color:#dc2626;font-size:1.15rem;">0 IQD</span>
                            </div>
                        </div>
                    </div>

                    <!-- Add Delivery + Add Payment side by side -->
                    <div class="form-columns">

                        <!-- Add Concrete Pour -->
                        <div class="card glass-card">
                            <div class="card-form-head">
                                <h3 style="margin:0;font-size:1rem;"><i class="fa-solid fa-truck"></i> Add Concrete Pour</h3>
                            </div>
                            <div class="data-form">
                                <div class="form-grid form-grid-single">
                                    <div class="form-group"><label><i class="fa-solid fa-calendar"></i> Date</label><input type="date" id="cd-date"></div>
                                    <div class="form-group"><label>Concrete Grade (نوع)</label><input type="text" id="cd-grade" placeholder="e.g. C-45 OPC"></div>
                                    <div class="form-group form-pair">
                                        <div><label>Quantity (m³)</label><input type="number" id="cd-quantity" step="0.001" min="0" placeholder="0.0"></div>
                                        <div><label>Unit Price</label><input type="number" id="cd-price" step="0.01" min="0" placeholder="0.00"></div>
                                    </div>
                                    <div class="form-group form-pair">
                                        <div><label>Upfront % <small style="opacity:.6">(Company Pays)</small></label><input type="number" id="cd-save-pct" step="0.01" min="0" max="100" value="30" placeholder="30"></div>
                                        <div><label>Debt % <small style="opacity:.6">(Owed to Us)</small></label><input type="number" id="cd-debt-pct" step="0.01" value="70" placeholder="70" readonly style="opacity:.6;"></div>
                                    </div>
                                    <div class="form-group"><label>Currency</label><select id="cd-currency" class="currency-select">
                                            <option value="IQD">IQD ع.د</option>
                                            <option value="USD">$ USD</option>
                                        </select></div>
                                    <div class="form-group"><label>Note (بم / Location)</label><input type="text" id="cd-note" placeholder="e.g. B4-8, Floor 3"></div>
                                </div>
                                <div style="margin-top:1rem;padding:1rem;background:var(--card-bg);border-radius:8px;border:1px solid var(--border-color);">
                                    <div style="display:flex;justify-content:space-between;margin-bottom:.4rem;">
                                        <span style="font-size:.85rem;color:var(--text-secondary);">Total:</span>
                                        <strong id="cd-preview-total">0 IQD</strong>
                                    </div>
                                    <div style="display:flex;justify-content:space-between;margin-bottom:.4rem;">
                                        <span style="font-size:.85rem;color:#4f8ef7;">Upfront:</span>
                                        <span id="cd-preview-upfront" style="color:#4f8ef7;font-weight:600;">0 IQD</span>
                                    </div>
                                    <div style="display:flex;justify-content:space-between;">
                                        <span style="font-size:.85rem;color:#ef4444;">Debt:</span>
                                        <span id="cd-preview-debt" style="color:#ef4444;font-weight:600;">0 IQD</span>
                                    </div>
                                </div>
                                <div style="margin-top:1.5rem;text-align:right;">
                                    <button class="btn btn-secondary hidden" id="cd-cancel-btn" data-i18n="cancel" onclick="ContractionModule.cancelDeliveryEdit()">Cancel</button>
                                    <button class="btn btn-primary" id="cd-submit-btn" onclick="ContractionModule.saveDelivery()"><i class="fa-solid fa-plus"></i> Add Delivery</button>
                                </div>
                            </div>
                        </div>

                        <!-- Record Payment -->
                        <div class="card glass-card">
                            <div class="card-form-head">
                                <h3 style="margin:0;font-size:1rem;"><i class="fa-solid fa-money-bill-wave"></i> Record Payment (واصل)</h3>
                            </div>
                            <div class="data-form">
                                <div class="form-grid form-grid-single">
                                    <div class="form-group"><label><i class="fa-solid fa-calendar"></i> Date</label><input type="date" id="cpay-date"></div>
                                    <div class="form-group">
                                        <label>Payment Amount</label>
                                        <div style="display:flex;gap:.5rem;">
                                            <input type="number" id="cpay-amount" step="0.01" min="0" placeholder="0.00" style="flex:1;" oninput="ContractionModule.calcPaymentIqd()">
                                            <select id="cpay-currency" class="currency-select" style="width:100px;" onchange="ContractionModule.calcPaymentIqd()">
                                                <option value="IQD">IQD ع.د</option>
                                                <option value="USD">$ USD</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div class="form-group"><label>Exchange Rate <small>(If paying in USD)</small></label><input type="number" id="cpay-rate" step="0.01" min="1" placeholder="e.g. 1480" oninput="ContractionModule.calcPaymentIqd()"></div>
                                    <div class="form-group"><label>Payment Type</label><select id="cpay-type" class="search-input">
                                            <option value="cash">Cash</option>
                                            <option value="bank">Bank Transfer</option>
                                            <option value="material">Material Exchange</option>
                                        </select></div>
                                    <div class="form-group"><label>Note / Receipt No.</label><input type="text" id="cpay-note" placeholder="e.g. Receipt #48"></div>
                                </div>
                                <div style="margin-top:1rem;text-align:right;font-weight:600;color:var(--accent-color);" id="cpay-preview-iqd"></div>
                                <div style="margin-top:1.5rem;text-align:right;">
                                    <button class="btn btn-primary" onclick="ContractionModule.savePayment()" style="background:linear-gradient(135deg,#16a34a,#15803d);border:none;"><i class="fa-solid fa-check"></i> Save Payment</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Deliveries Table -->
                    <div class="recent-entries glass-card" style="margin-bottom:1.5rem;">
                        <div class="card-header">
                            <h2><i class="fa-solid fa-truck"></i> Concrete Deliveries</h2>
                        </div>
                        <div class="table-responsive">
                            <table id="cd-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Date</th>
                                        <th>Grade (نوع)</th>
                                        <th style="text-align:right;">m³</th>
                                        <th style="text-align:right;">Unit Price</th>
                                        <th style="text-align:right;">Total</th>
                                        <th style="text-align:center;">Split %</th>
                                        <th style="text-align:right;">Debt Amount</th>
                                        <th>Note / Location</th>
                                        <th style="text-align:right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="cd-tbody"></tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Payments Table -->
                    <div class="recent-entries glass-card">
                        <div class="card-header">
                            <h2><i class="fa-solid fa-money-bill-transfer"></i> Payments History (الواصل)</h2>
                        </div>
                        <div class="table-responsive">
                            <table id="cp-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Date</th>
                                        <th>Type</th>
                                        <th style="text-align:right;">Amount</th>
                                        <th>Note / Receipt</th>
                                        <th style="text-align:right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="cp-tbody"></tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </section>

            <!-- ===== MODULE: ADDITIVES ===== -->
            <section id="additives-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-flask-vial" style="margin-inline-end:.4rem;color:#8b5cf6;"></i>Additives — Baghdad</h2>
                </div>

                <div class="module-tabs" id="additives-tabs">
                    <div class="module-tab active" data-tab="additives-entry">New Entry</div>
                    <div class="module-tab" data-tab="additives-reports">Reports</div>
                </div>

                <div id="additives-entry" class="module-tab-view active-tab-view">
                    <div class="card glass-card">
                        <form id="additives-entry-form" class="data-form">
                            <div class="form-grid">
                                <div class="form-group"><label>Date</label><input type="date" id="additives-date" required></div>
                                <div class="form-group position-relative">
                                    <label>Name</label>
                                    <input type="text" id="additives-name" placeholder="Enter or select a name" required autocomplete="off">
                                    <ul id="additives-name-suggestions" class="suggestions-list hidden"></ul>
                                </div>
                                <div class="form-group">
                                    <label>Unit Price</label>
                                    <div class="price-currency-row">
                                        <input type="number" id="additives-price" step="0.01" min="0" placeholder="0.00" required>
                                        <select id="additives-currency" class="currency-select">
                                            <option value="USD">$ USD</option>
                                            <option value="IQD">IQD ع.د</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="form-group"><label>Exchange Rate (Optional)</label><input type="number" id="additives-exchange-rate" step="0.01" min="1" placeholder="e.g. 1540"></div>
                                <div class="form-group">
                                    <label>Quantity (tons)</label>
                                    <input type="number" id="additives-quantity" step="0.01" min="0" placeholder="0">
                                    <div class="dim-calc-toggle" onclick="toggleDimCalc('additives')"><i class="fa-solid fa-ruler-combined"></i> Calculate from m × m</div>
                                    <div id="dim-calc-additives" class="dim-calc-panel hidden">
                                        <div class="dim-row">
                                            <div class="dim-field"><label>Length (m)</label><input type="number" id="a-length" step="0.01" min="0" placeholder="0.00" oninput="calcDim('additives')"></div>
                                            <span class="dim-x">×</span>
                                            <div class="dim-field"><label>Width (m)</label><input type="number" id="a-width" step="0.01" min="0" placeholder="0.00" oninput="calcDim('additives')"></div>
                                        </div>
                                        <button type="button" class="btn btn-secondary btn-sm dim-use-btn" onclick="useDimResult('additives')"><i class="fa-solid fa-arrow-down"></i> Use this value</button>
                                    </div>
                                </div>
                                <div class="form-group"><label>Transporter Name</label><input type="text" id="additives-transporter" placeholder="e.g., John Doe" required></div>
                                <div class="form-group"><label>Transporter Price (Optional, per unit)</label><input type="number" id="additives-transporter-price" step="0.01" min="0" placeholder="0.00"></div>
                                <div class="form-group"><label>Plate No.</label><input type="text" id="additives-plate" placeholder="ABC-1234" required></div>
                                <div class="form-group"><label>Location</label><input type="text" id="additives-location" placeholder="Destination/Origin" required></div>
                                <div class="form-group"><label>Company</label><input type="text" id="additives-company" placeholder="Company Name" required></div>
                                <div class="form-group"><label>Invoice Number</label><input type="text" id="additives-invoice" placeholder="#INV-000" required></div>
                                <div class="form-group"><label>Note (Optional)</label><input type="text" id="additives-note" placeholder="Optional note"></div>
                            </div>
                            <div class="form-actions">
                                <div class="total-preview">
                                    <span>Estimated Total:</span>
                                    <strong id="additives-total-preview">$0.00</strong>
                                    <span id="additives-preview-alt" class="preview-alt"></span>
                                </div>
                                <button type="submit" class="btn btn-primary" id="additives-submit-btn">Save Entry</button>
                            </div>
                        </form>
                    </div>
                </div>

                <div id="additives-reports" class="module-tab-view"></div>

                <div id="additives-report-container" class="hidden">
                    <div class="stats-grid">
                        <div class="stat-card glass-card">
                            <div class="stat-icon" style="background:var(--accent-subtle);color:var(--accent-color);flex-shrink:0;"><i class="fa-solid fa-dollar-sign"></i></div>
                            <div class="stat-info">
                                <h3 id="additives-report-title">Total Revenue</h3>
                                <p class="stat-value" id="additives-report-total">$0.00</p>
                                <span class="stat-qty">USD</span>
                            </div>
                        </div>
                        <div class="stat-card glass-card sc-iqd">
                            <div class="stat-icon" style="background:rgba(245,158,11,.15);color:#f59e0b;flex-shrink:0;"><i class="fa-solid fa-coins"></i></div>
                            <div class="stat-info">
                                <h3>IQD Equivalent</h3>
                                <p class="stat-value-iqd" id="additives-report-total-iqd">0 IQD</p>
                                <span class="stat-qty">Iraqi Dinar</span>
                            </div>
                        </div>
                        <div class="stat-card glass-card sc-qty">
                            <div class="stat-icon" style="background:rgba(16,185,129,.15);color:#10b981;flex-shrink:0;"><i class="fa-solid fa-weight-scale"></i></div>
                            <div class="stat-info">
                                <h3>Total Quantity</h3>
                                <p class="stat-value-qty" id="additives-report-qty">0 tons</p>
                                <span class="stat-qty">tons</span>
                            </div>
                        </div>
                    </div>
                    <div class="search-container mt-4" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                        <input type="text" id="additives-search" class="search-input" placeholder="Search..." autocomplete="off" style="flex:1;min-width:200px;">
                        <input type="date" id="additives-date-from" class="search-input" onchange="renderModuleReport('additives')" style="width:auto;">
                        <span style="color:var(--text-secondary)">to</span>
                        <input type="date" id="additives-date-to" class="search-input" onchange="renderModuleReport('additives')" style="width:auto;">
                    </div>
                    <div class="recent-entries glass-card mt-4">
                        <div class="card-header">
                            <h2>Entries</h2>
                            <div class="dashboard-actions">
                                <button class="btn btn-secondary btn-sm" onclick="printReport('additives')"><i class="fa-solid fa-print"></i> Print Report</button>
                                <a href="api.php?action=export_csv&amp;table=additives" class="btn btn-primary btn-sm">Export CSV</a>
                            </div>
                        </div>
                        <div class="table-responsive">
                            <table id="additives-entries-table">
                                <thead id="additives-table-head">
                                    <tr></tr>
                                </thead>
                                <tbody></tbody>
                            </table>

                            <!-- Purchasing Card -->
                            <div class="module-card" style="background:linear-gradient(135deg,rgba(16,185,129,.12),rgba(5,150,105,.06));border:1px solid rgba(16,185,129,.25);" onclick="openModule('purchasing')">
                                <div class="mc-glow" style="background:radial-gradient(circle at 30% 30%,rgba(16,185,129,.3),transparent 65%);"></div>
                                <div class="mc-arrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg></div>
                                <div class="mc-icon" style="color:#10b981;"><i class="fa-solid fa-truck-fast"></i></div>
                                <h2 data-i18n="purchasing">Purchasing</h2>
                                <p>Cement & material purchasing contracts — track 70% upfront payments and 30% debt withheld for suppliers.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-purchasing-contracts">—</span><span>Contracts</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <!-- ===== MODULE: PURCHASING / SUPPLIER DEBT ===== -->
            <section id="purchasing-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-truck-fast" style="margin-inline-end:.5rem;color:#10b981;"></i>Purchasing (Supplier Debt)</h2>
                </div>

                <!-- Contracts View -->
                <div id="purchasing-contracts-view">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
                        <h3 style="margin:0;font-size:1rem;color:var(--text-secondary);">Supplier Contracts</h3>
                        <button class="btn btn-primary btn-sm" onclick="document.getElementById('new-purchasing-panel').classList.toggle('hidden')">
                            <i class="fa-solid fa-plus"></i> New Contract
                        </button>
                    </div>
                    <div id="new-purchasing-panel" class="card hidden" style="margin-bottom:1.5rem; overflow:hidden; background:var(--glass-bg); backdrop-filter:blur(20px) saturate(160%); -webkit-backdrop-filter:blur(20px) saturate(160%); box-shadow:var(--glass-shadow);">
                        <div style="padding:1.25rem 1.5rem; border-bottom:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; background:var(--bg-elevated);">
                            <h3 style="margin:0; font-size:1rem; font-weight:700;"><i class="fa-solid fa-file-contract" style="margin-inline-end:.4rem; color:#10b981;"></i> New Supplier Contract</h3>
                            <button class="btn btn-secondary btn-sm" onclick="document.getElementById('new-purchasing-panel').classList.add('hidden')"><i class="fa-solid fa-times"></i></button>
                        </div>
                        <form id="new-purchasing-form" onsubmit="event.preventDefault();PurchasingModule.saveContract();" style="padding:1.5rem 2rem;">
                            <div class="form-grid">
                                <div class="form-group">
                                    <label><i class="fa-solid fa-building"></i> Supplier Company *</label>
                                    <input type="text" id="np-company" placeholder="e.g. Mass Cement Factory" required autocomplete="off">
                                </div>
                                <div class="form-group">
                                    <label><i class="fa-solid fa-hard-hat"></i> Project / Material Name</label>
                                    <input type="text" id="np-project" placeholder="e.g. Cement Supply">
                                </div>
                                <div class="form-group">
                                    <label><i class="fa-solid fa-calendar-day"></i> Start Date</label>
                                    <input type="date" id="np-start-date">
                                </div>
                                <div class="form-group">
                                    <label><i class="fa-solid fa-money-bill-wave"></i> Monthly Purchase Amount *</label>
                                    <div class="price-currency-row">
                                        <input type="number" id="np-monthly-amount" step="0.01" min="0" placeholder="e.g. 10000" required>
                                        <select id="np-currency" class="currency-select">
                                            <option value="USD">$ USD</option>
                                            <option value="IQD">IQD ع.د</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label>Exchange Rate <small style="opacity:.6">(Optional)</small></label>
                                    <input type="number" id="np-exchange-rate" step="0.01" min="1" placeholder="e.g. 1480">
                                </div>
                                <div class="form-group">
                                    <label><i class="fa-solid fa-piggy-bank"></i> We Withhold % <small style="opacity:.6">(Debt to Supplier)</small></label>
                                    <input type="number" id="np-save-pct" step="0.01" min="0" max="100" value="30" oninput="PurchasingModule.calcContractSplit('save')">
                                </div>
                                <div class="form-group">
                                    <label><i class="fa-solid fa-hand-holding-dollar"></i> We Pay Upfront %</label>
                                    <input type="number" id="np-payable-pct" step="0.01" value="70" oninput="PurchasingModule.calcContractSplit('pay')">
                                </div>
                                <div class="form-group">
                                    <label><i class="fa-solid fa-note-sticky"></i> Note <small style="opacity:.6">(Optional)</small></label>
                                    <input type="text" id="np-note" placeholder="Optional description">
                                </div>
                            </div>
                            <div style="margin-top:1.25rem; display:flex; gap:.75rem; align-items:stretch;">
                                <div style="flex:1; padding:.9rem 1rem; background:rgba(239,68,68,.07); border:1.5px solid rgba(239,68,68,.25); border-radius:12px; text-align:center;">
                                    <div style="font-size:.7rem; color:#ef4444; font-weight:700; text-transform:uppercase; letter-spacing:.07em; margin-bottom:.35rem;"><i class="fa-solid fa-piggy-bank"></i> We Withhold (Debt)</div>
                                    <div id="np-preview-withhold" style="font-size:1.5rem; font-weight:800; color:#ef4444; line-height:1;">30%</div>
                                    <div id="np-preview-withhold-amt" style="font-size:.88rem; color:#ef4444; opacity:.75; margin-top:.35rem; font-weight:600;"></div>
                                </div>
                                <div style="display:flex; align-items:center; font-size:1.1rem; color:var(--text-muted); font-weight:700; padding:0 .2rem;">+</div>
                                <div style="flex:1; padding:.9rem 1rem; background:rgba(16,185,129,.07); border:1.5px solid rgba(16,185,129,.25); border-radius:12px; text-align:center;">
                                    <div style="font-size:.7rem; color:#10b981; font-weight:700; text-transform:uppercase; letter-spacing:.07em; margin-bottom:.35rem;"><i class="fa-solid fa-hand-holding-dollar"></i> We Pay Upfront</div>
                                    <div id="np-preview-pay" style="font-size:1.5rem; font-weight:800; color:#10b981; line-height:1;">70%</div>
                                    <div id="np-preview-pay-amt" style="font-size:.88rem; color:#10b981; opacity:.75; margin-top:.35rem; font-weight:600;"></div>
                                </div>
                            </div>
                            <div class="form-actions">
                                <div></div>
                                <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Create Contract</button>
                            </div>
                        </form>
                    </div>
                    <div id="purchasing-contracts-list"></div>
                </div>

                <!-- Contract Detail View -->
                <div id="purchasing-detail-view" class="hidden">
                    <div class="contraction-detail-header glass-card" style="margin-bottom:1rem;">
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:1rem;">
                            <div>
                                <button class="btn btn-secondary btn-sm" onclick="PurchasingModule.backToContracts()" style="margin-bottom:.75rem;"><i class="fa-solid fa-arrow-left"></i> All Contracts</button>
                                <h2 id="pc-detail-company" style="margin:0;font-size:1.25rem;"></h2>
                                <p id="pc-detail-project" style="color:var(--text-secondary);margin:.25rem 0 0;font-size:.9rem;"></p>
                                <span id="pc-detail-split" style="font-size:.8rem;color:var(--accent-color);font-weight:600;"></span>
                            </div>
                            <div style="display:flex;gap:.5rem;">
                                <button class="btn btn-secondary btn-sm" onclick="PurchasingModule.printReport()"><i class="fa-solid fa-print"></i> Print Report</button>
                            </div>
                        </div>
                        <div class="contraction-summary-grid" style="margin-top:1.25rem;">
                            <div class="cs-box"><span class="cs-label"><i class="fa-solid fa-money-bill-wave"></i> Total Cost</span><span class="cs-val" id="pc-total-billed">$0.00</span></div>
                            <div class="cs-box" style="border-color:rgba(239,68,68,.3);background:rgba(239,68,68,.07);"><span class="cs-label"><i class="fa-solid fa-piggy-bank" style="color:#ef4444;"></i> We Withheld (Debt)</span><span class="cs-val" id="pc-total-saved" style="color:#ef4444;">$0.00</span></div>
                            <div class="cs-box" style="border-color:rgba(34,197,94,.3);background:rgba(34,197,94,.07);"><span class="cs-label"><i class="fa-solid fa-hand-holding-dollar" style="color:#22c55e;"></i> We Paid</span><span class="cs-val" id="pc-total-payable" style="color:#22c55e;">$0.00</span></div>
                            <div class="cs-box" style="border-color:rgba(239,68,68,.35);background:rgba(239,68,68,.08);"><span class="cs-label"><i class="fa-solid fa-clock" style="color:#ef4444;"></i> Outstanding Debt to Supplier</span><span class="cs-val" id="pc-savings-owed" style="color:#ef4444;">$0.00</span></div>
                        </div>
                    </div>

                    <!-- Add Month Form -->
                    <div class="card glass-card" id="pm-add-month-card" style="margin-bottom:1.5rem;">
                        <div class="card-form-head">
                            <h3 style="margin:0;font-size:1rem;"><i class="fa-solid fa-calendar-plus"></i> Add Monthly Purchase</h3>
                        </div>
                        <div class="data-form">
                            <div class="form-grid">
                                <div class="form-group"><label><i class="fa-solid fa-calendar"></i> Month</label><input type="month" id="pm-date"></div>
                                <div class="form-group">
                                    <label><i class="fa-solid fa-money-bill-wave"></i> Total Monthly Cost</label>
                                    <div class="price-currency-row">
                                        <input type="number" id="pm-monthly-amount" step="0.01" min="0" placeholder="0.00" oninput="PurchasingModule.calcMonthSplit()">
                                        <select id="pm-currency" class="currency-select" onchange="PurchasingModule.calcMonthSplit()">
                                            <option value="USD">$ USD</option>
                                            <option value="IQD">IQD ع.د</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="form-group"><label>Exchange Rate (Optional)</label><input type="number" id="pm-exchange-rate" step="0.01" min="1" placeholder="e.g. 1480"></div>
                                <div class="form-group"><label><i class="fa-solid fa-piggy-bank"></i> We Withhold % (Debt)</label><input type="number" id="pm-save-pct" step="0.01" min="0" max="100" oninput="PurchasingModule.calcMonthSplit('save')"></div>
                                <div class="form-group"><label>We Pay %</label><input type="number" id="pm-payable-pct" step="0.01" oninput="PurchasingModule.calcMonthSplit('pay')"></div>
                                <div class="form-group"><label><i class="fa-solid fa-note-sticky"></i> Note</label><input type="text" id="pm-note" placeholder="Optional note for this month"></div>
                            </div>
                            <input type="hidden" id="pm-save-amount">
                            <input type="hidden" id="pm-payable-amount">
                            <div class="contraction-preview-row">
                                <div class="cp-item cp-save" style="color:#ef4444;background:rgba(239,68,68,.05);border-color:rgba(239,68,68,.2);"><i class="fa-solid fa-piggy-bank"></i><span>We Withheld (Debt):</span><strong id="pm-preview-save">$0.00</strong></div>
                                <div class="cp-divider">+</div>
                                <div class="cp-item cp-pay" style="color:#10b981;background:rgba(16,185,129,.05);border-color:rgba(16,185,129,.2);"><i class="fa-solid fa-hand-holding-dollar"></i><span>We Pay Upfront:</span><strong id="pm-preview-payable">$0.00</strong></div>
                            </div>
                            <div class="form-actions">
                                <div></div><button class="btn btn-primary" onclick="PurchasingModule.saveMonth()"><i class="fa-solid fa-floppy-disk"></i> Save Month</button>
                            </div>
                        </div>
                    </div>

                    <!-- Months Table -->
                    <div class="recent-entries glass-card">
                        <div class="card-header">
                            <h2><i class="fa-solid fa-calendar-days"></i> Monthly Purchases</h2>
                        </div>
                        <div class="table-responsive">
                            <table id="pm-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Month</th>
                                        <th>Total Cost</th>
                                        <th>Split (Withheld Debt / Paid Upfront)</th>
                                        <th>Debt Status</th>
                                        <th>Note</th>
                                        <th style="text-align:right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="pm-tbody"></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </section>


            <!-- ===== MODULE: GASOLINE ACCOUNTING ===== -->
            <section id="gasoline-acct-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span>Back</span>
                    </button>
                    <h2><i class="fa-solid fa-gas-pump" style="margin-inline-end:.4rem;color:#eab308;"></i>Gasoline Accounting — Baghdad</h2>
                    <button class="btn btn-secondary btn-sm" onclick="GasolineModule.openCompanies()" style="margin-inline-start:auto;">
                        <i class="fa-solid fa-building"></i> Companies / Files
                    </button>
                </div>

                <!-- Summary Stats -->
                <div class="stats-grid" id="gasoline-stats-grid" style="margin-bottom:1.25rem;">
                    <div class="stat-card glass-card">
                        <div class="stat-info">
                            <h3>Total Liters</h3>
                            <p class="stat-value" id="gsl-stat-liters">0.00 L</p>
                            <span class="stat-qty" id="gsl-stat-count">0 entries</span>
                        </div>
                    </div>
                    <div class="stat-card glass-card">
                        <div class="stat-info">
                            <h3 data-i18n="total_cost">Total Cost</h3>
                            <p class="stat-value" id="gsl-stat-total">0 IQD</p>
                        </div>
                    </div>
                    <div class="stat-card glass-card">
                        <div class="stat-info">
                            <h3 data-i18n="total_paid">Total Paid</h3>
                            <p class="stat-value" id="gsl-stat-paid" style="color:#22c55e;">0 IQD</p>
                        </div>
                    </div>
                    <div class="stat-card glass-card">
                        <div class="stat-info">
                            <h3 data-i18n="balance_due">Balance Due</h3>
                            <p class="stat-value" id="gsl-stat-balance" style="color:#ef4444;">0 IQD</p>
                        </div>
                    </div>
                </div>

                <!-- Entry Form -->
                <div class="card glass-card" style="margin-bottom:1.5rem;" id="gasoline-form-card">
                    <div class="card-form-head">
                        <h3 style="margin:0; font-size:1rem;" id="gasoline-form-title"><i class="fa-solid fa-plus"></i> New Gasoline Entry</h3>
                        <button class="btn btn-secondary btn-sm" id="gasoline-form-cancel-btn" onclick="GasolineModule.cancelEdit()" style="display:none;">Cancel</button>
                    </div>
                    <div class="data-form">
                        <input type="hidden" id="gsl-editing-id">
                        <div class="form-grid">
                            <div class="form-group">
                                <label><i class="fa-solid fa-calendar"></i> Date</label>
                                <input type="date" id="gsl-date" required>
                            </div>
                            <div class="form-group">
                                <label><i class="fa-solid fa-location-dot"></i> Location</label>
                                <input type="text" id="gsl-location" placeholder="e.g. Site A, Baghdad" autocomplete="off">
                            </div>
                            <div class="form-group">
                                <label><i class="fa-solid fa-flask"></i> Liter</label>
                                <input type="number" id="gsl-liter" step="0.01" min="0" placeholder="0.00" oninput="GasolineModule.recalc()">
                            </div>
                            <div class="form-group">
                                <label><i class="fa-solid fa-oil-can"></i> Capacity (L/barrel)</label>
                                <input type="number" id="gsl-capacity" step="0.0001" min="0" placeholder="e.g. 159" oninput="GasolineModule.recalc()">
                            </div>
                            <div class="form-group">
                                <label>m/barrel <small style="color:var(--text-secondary);font-weight:400;">(auto)</small></label>
                                <input type="number" id="gsl-m-per-barrel" step="0.0001" min="0" placeholder="auto" readonly style="opacity:.7;cursor:default;background:var(--bg-color);">
                            </div>
                            <div class="form-group">
                                <label><i class="fa-solid fa-money-bill-wave"></i> Price/Barrel</label>
                                <div class="price-currency-row">
                                    <input type="number" id="gsl-price-barrel" step="0.01" min="0" placeholder="0.00" oninput="GasolineModule.recalc()">
                                    <select id="gsl-currency" class="currency-select" onchange="GasolineModule.recalc()">
                                        <option value="IQD">IQD ع.د</option>
                                        <option value="USD">$ USD</option>
                                    </select>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Exchange Rate (Optional)</label>
                                <input type="number" id="gsl-exchange-rate" step="0.01" min="1" placeholder="e.g. 1480">
                            </div>
                            <div class="form-group">
                                <label><i class="fa-solid fa-receipt"></i> Invoice #</label>
                                <input type="text" id="gsl-invoice" placeholder="e.g. INV-001" autocomplete="off">
                            </div>
                            <div class="form-group">
                                <label>Note (Optional)</label>
                                <input type="text" id="gsl-note" placeholder="Optional note">
                            </div>
                        </div>
                        <!-- Calculated preview -->
                        <div style="display:flex; flex-wrap:wrap; gap:1rem; margin:.5rem 0 1rem; padding:.85rem 1rem; background:var(--bg-color); border-radius:12px; border:1px solid var(--border-color);">
                            <div style="display:flex; align-items:center; gap:.5rem; font-size:.9rem;">
                                <span style="color:var(--text-secondary);">Price/Liter:</span>
                                <strong id="gsl-preview-ppl" style="color:#eab308;">—</strong>
                            </div>
                            <div style="color:var(--text-secondary); font-size:1.1rem; font-weight:700;">×</div>
                            <div style="display:flex; align-items:center; gap:.5rem; font-size:.9rem;">
                                <span style="color:var(--text-secondary);">Liters:</span>
                                <strong id="gsl-preview-liters">—</strong>
                            </div>
                            <div style="color:var(--text-secondary); font-size:1.1rem; font-weight:700;">=</div>
                            <div style="display:flex; align-items:center; gap:.5rem; font-size:.9rem;">
                                <span style="color:var(--text-secondary);">Total:</span>
                                <strong id="gsl-preview-total" style="color:var(--accent-color); font-size:1.1rem;">—</strong>
                            </div>
                        </div>
                        <div class="form-actions">
                            <div></div>
                            <button class="btn btn-primary" id="gsl-save-btn" onclick="GasolineModule.saveEntry()">
                                <i class="fa-solid fa-floppy-disk"></i> Save Entry
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Entries Table -->
                <div class="recent-entries glass-card">
                    <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:.5rem;">
                        <h2><i class="fa-solid fa-list"></i> Gasoline Records</h2>
                        <div style="display:flex; gap:.5rem; flex-wrap:wrap; align-items:center;">
                            <input type="text" id="gsl-search" placeholder="Search location / note…" class="search-input" style="width:200px;" oninput="GasolineModule.renderTable()">
                            <input type="date" id="gsl-date-from" class="search-input" style="width:auto;" onchange="GasolineModule.renderTable()">
                            <span style="color:var(--text-secondary); font-size:.85rem;">to</span>
                            <input type="date" id="gsl-date-to" class="search-input" style="width:auto;" onchange="GasolineModule.renderTable()">
                            <button class="btn btn-secondary btn-sm" onclick="GasolineModule.printReport()"><i class="fa-solid fa-print"></i> Print</button>
                            <button class="btn btn-secondary btn-sm" onclick="GasolineModule.exportEntries()"><i class="fa-solid fa-file-excel"></i> Export Excel</button>
                            <button class="btn btn-primary btn-sm" onclick="GasolineModule.printInvoice()" style="background:linear-gradient(135deg,#1a3a8f,#2d5be3);border-color:#1a3a8f;"><i class="fa-solid fa-file-invoice"></i> Invoice</button>
                        </div>
                    </div>
                    <div class="table-responsive">
                        <table id="gsl-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Date</th>
                                    <th>Location</th>
                                    <th>Invoice</th>
                                    <th>Liter</th>
                                    <th>Capacity</th>
                                    <th>m/barrel</th>
                                    <th>Price/Barrel</th>
                                    <th>Price/Liter</th>
                                    <th>Total</th>
                                    <th>Paid</th>
                                    <th>Balance</th>
                                    <th style="text-align:right;">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="gsl-tbody"></tbody>
                        </table>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: GASOLINE ACCOUNTING PAYMENTS ===== -->
            <section id="gasoline-acct-payments-view" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="GasolineModule.backToList()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span>Back to Gasoline</span>
                    </button>
                    <h2><i class="fa-solid fa-money-bill-wave" style="color:#22c55e;margin-inline-end:.4rem;"></i>Payments — <span id="gsl-pay-title"></span></h2>
                </div>

                <div style="display:flex; gap:1rem; flex-wrap:wrap; margin-bottom:1.25rem;">
                    <div class="cs-box" style="flex:1; min-width:140px;"><span class="cs-label" data-i18n="total_cost">Total Cost</span><span class="cs-val" id="gsl-pay-total">—</span></div>
                    <div class="cs-box" style="flex:1; min-width:140px; border-color:rgba(34,197,94,.3); background:rgba(34,197,94,.06);"><span class="cs-label" style="color:#22c55e;" data-i18n="total_paid">Total Paid</span><span class="cs-val" id="gsl-pay-paid" style="color:#22c55e;">—</span></div>
                    <div class="cs-box" style="flex:1; min-width:140px; border-color:rgba(239,68,68,.3); background:rgba(239,68,68,.06);"><span class="cs-label" style="color:#ef4444;" data-i18n="balance_due">Balance Due</span><span class="cs-val" id="gsl-pay-balance" style="color:#ef4444;">—</span></div>
                </div>

                <!-- Add Payment Form -->
                <div class="card glass-card" style="margin-bottom:1.5rem;" id="gsl-add-payment-form">
                    <div class="card-form-head">
                        <h3 style="margin:0; font-size:1rem;"><i class="fa-solid fa-plus"></i> Record Payment</h3>
                    </div>
                    <div class="data-form">
                        <input type="hidden" id="gsl-pay-entry-id">
                        <div class="form-grid">
                            <div class="form-group">
                                <label>Payment Date</label>
                                <input type="date" id="gsl-pay-date">
                            </div>
                            <div class="form-group">
                                <label>Amount</label>
                                <div class="price-currency-row">
                                    <input type="number" id="gsl-pay-amount" step="0.01" min="0" placeholder="0.00">
                                    <select id="gsl-pay-currency" class="currency-select">
                                        <option value="IQD">IQD ع.د</option>
                                        <option value="USD">$ USD</option>
                                    </select>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Exchange Rate (Optional)</label>
                                <input type="number" id="gsl-pay-exchange-rate" step="0.01" min="1" placeholder="e.g. 1480">
                            </div>
                            <div class="form-group">
                                <label>Invoice # (Optional)</label>
                                <input type="text" id="gsl-pay-invoice" placeholder="e.g. INV-001">
                            </div>
                            <div class="form-group">
                                <label>Note (Optional)</label>
                                <input type="text" id="gsl-pay-note" placeholder="e.g. Bank transfer">
                            </div>
                        </div>
                        <div class="form-actions">
                            <div></div>
                            <button class="btn btn-primary" onclick="GasolineModule.savePayment()">
                                <i class="fa-solid fa-money-bill-wave"></i> Record Payment
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Payments Table -->
                <div class="recent-entries glass-card">
                    <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:.5rem;">
                        <h2><i class="fa-solid fa-list"></i> Payment History</h2>
                        <button class="btn btn-primary btn-sm" onclick="GasolineModule.exportPayments()">
                            <i class="fa-solid fa-file-excel"></i> Export Excel
                        </button>
                    </div>
                    <div class="table-responsive">
                        <table id="gsl-pay-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Date</th>
                                    <th>Amount (IQD)</th>
                                    <th>Amount (USD)</th>
                                    <th>Invoice</th>
                                    <th>Note</th>
                                    <th style="text-align:right;">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="gsl-pay-tbody"></tbody>
                        </table>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: GASOLINE COMPANIES — FINANCIAL FILES ===== -->
            <section id="gasoline-acct-companies-view" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span>Back</span>
                    </button>
                    <h2><i class="fa-solid fa-folder-open" style="margin-inline-end:.4rem;color:#f97316;"></i>Gasoline Companies — Financial Files</h2>
                    <button class="btn btn-secondary btn-sm" onclick="GasolineModule.backFromCompanies()" style="margin-inline-start:auto;">
                        <i class="fa-solid fa-gas-pump"></i> Gasoline Records
                    </button>
                </div>

                <!-- Add Company Form -->
                <div class="card glass-card" style="margin-bottom:1.5rem;" id="gsl-company-form-card">
                    <div class="card-form-head">
                        <h3 style="margin:0; font-size:1rem;" id="gsl-company-form-title"><i class="fa-solid fa-plus"></i> New Company File</h3>
                        <button class="btn btn-secondary btn-sm" id="gsl-company-cancel-btn" onclick="GasolineModule.cancelCompanyEdit()" style="display:none;">Cancel</button>
                    </div>
                    <div class="data-form">
                        <input type="hidden" id="gsl-company-editing-id">
                        <datalist id="gsl-company-datalist"></datalist>
                        <div class="form-grid">
                            <div class="form-group">
                                <label><i class="fa-solid fa-building"></i> Company Name</label>
                                <input type="text" id="gsl-company-name" placeholder="e.g. Al-Rashid Company" autocomplete="off">
                            </div>
                            <div class="form-group">
                                <label><i class="fa-solid fa-phone"></i> Phone (Optional)</label>
                                <input type="text" id="gsl-company-phone" placeholder="+964..." autocomplete="off">
                            </div>
                            <div class="form-group">
                                <label>Note (Optional)</label>
                                <input type="text" id="gsl-company-note" placeholder="Optional note">
                            </div>
                        </div>
                        <div class="form-actions">
                            <div></div>
                            <button class="btn btn-primary" onclick="GasolineModule.saveCompany()">
                                <i class="fa-solid fa-floppy-disk"></i> Save Company
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Companies Table -->
                <div class="recent-entries glass-card">
                    <div class="card-header">
                        <h2><i class="fa-solid fa-briefcase"></i> Company Financial Files</h2>
                    </div>
                    <div class="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Company</th>
                                    <th>Phone</th>
                                    <th>Total (IQD)</th>
                                    <th>Paid (IQD)</th>
                                    <th>Net Balance</th>
                                    <th style="text-align:right;">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="gsl-companies-tbody"></tbody>
                        </table>
                    </div>
                </div>
            </section>

            <!-- ===== MODULE: CEMENT ===== -->
            <section id="cemet-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-industry"></i> Cement — Baghdad</h2>
                </div>

                <div class="module-tabs" id="cemet-tabs">
                    <div class="module-tab active" data-tab="cemet-entry">New Entry</div>
                    <div class="module-tab" data-tab="cemet-reports">Reports</div>
                    <div class="module-tab" data-tab="cemet-financial"><i class="fa-solid fa-chart-line" style="margin-inline-end:.3rem;"></i>Financial Analysis</div>
                </div>

                <!-- New Entry Tab -->
                <div id="cemet-entry" class="module-tab-view active-tab-view">
                    <div class="card glass-card">
                        <form id="cemet-entry-form" class="data-form">
                            <div class="form-grid">
                                <div class="form-group"><label>Date</label><input type="date" id="cemet-date" required></div>
                                <div class="form-group position-relative">
                                    <label>Name</label>
                                    <input type="text" id="cemet-name" placeholder="Enter or select a name" required autocomplete="off">
                                    <ul id="cemet-name-suggestions" class="suggestions-list hidden"></ul>
                                </div>
                                <div class="form-group">
                                    <label>Unit Price</label>
                                    <div class="price-currency-row">
                                        <input type="number" id="cemet-price" step="0.01" min="0" placeholder="0.00" required>
                                        <select id="cemet-currency" class="currency-select">
                                            <option value="USD">$ USD</option>
                                            <option value="IQD">IQD ع.د</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label>Exchange Rate (Optional)</label>
                                    <input type="number" id="cemet-exchange-rate" step="0.01" min="1" placeholder="e.g. 1480">
                                </div>
                                <div class="form-group">
                                    <label>Quantity (tons)</label>
                                    <input type="number" id="cemet-quantity" step="0.01" min="0" placeholder="0">
                                </div>
                                <div class="form-group"><label>Transporter Name</label><input type="text" id="cemet-transporter" placeholder="e.g., John Doe" required></div>
                                <div class="form-group"><label>Transporter Price (Optional, per unit)</label><input type="number" id="cemet-transporter-price" step="0.01" min="0" placeholder="0.00"></div>
                                <div class="form-group"><label>Plate No.</label><input type="text" id="cemet-plate" placeholder="ABC-1234" required></div>
                                <div class="form-group"><label>Location</label><input type="text" id="cemet-location" placeholder="Destination/Origin" required></div>
                                <div class="form-group"><label>Company</label><input type="text" id="cemet-company" placeholder="Company Name" required></div>
                                <div class="form-group"><label>Invoice Number</label><input type="text" id="cemet-invoice" placeholder="#INV-000" required></div>
                                <div class="form-group"><label>Note (Optional)</label><input type="text" id="cemet-note" placeholder="Optional note"></div>
                            </div>
                            <div class="form-actions">
                                <div class="total-preview">
                                    Estimated Total: <strong id="cemet-total-preview">$0.00</strong>
                                    <span id="cemet-preview-alt" class="preview-alt"></span>
                                </div>
                                <button type="submit" class="btn btn-primary" id="cemet-submit-btn">Save Entry</button>
                            </div>
                        </form>
                    </div>
                </div>

                <div id="cemet-reports" class="module-tab-view"></div>

                <!-- Financial Analysis Tab -->
                <div id="cemet-financial" class="module-tab-view">
                    <div class="stats-grid" style="margin-bottom:1.25rem;">
                        <div class="stat-card glass-card">
                            <div class="stat-info">
                                <h3><i class="fa-solid fa-file-invoice-dollar" style="color:#4f8ef7;margin-inline-end:.3rem;"></i>Total Cost</h3>
                                <p class="stat-value" id="cemet-fin-stat-total" style="font-size:1rem;">0 IQD</p>
                            </div>
                        </div>
                        <div class="stat-card glass-card">
                            <div class="stat-info">
                                <h3><i class="fa-solid fa-circle-check" style="color:#22c55e;margin-inline-end:.3rem;"></i>Total Paid</h3>
                                <p class="stat-value" id="cemet-fin-stat-paid" style="color:#22c55e;font-size:1rem;">0 IQD</p>
                            </div>
                        </div>
                        <div class="stat-card glass-card">
                            <div class="stat-info">
                                <h3><i class="fa-solid fa-circle-exclamation" style="color:#ef4444;margin-inline-end:.3rem;"></i>Balance Due</h3>
                                <p class="stat-value" id="cemet-fin-stat-balance" style="color:#ef4444;font-size:1rem;">0 IQD</p>
                            </div>
                        </div>
                        <div class="stat-card glass-card" style="cursor:pointer;border-color:rgba(79,142,247,.3);background:rgba(79,142,247,.07);" onclick="MaterialFinance.openPaymentHistory('cemet')">
                            <div class="stat-info">
                                <h3><i class="fa-solid fa-clock-rotate-left" style="color:#4f8ef7;margin-inline-end:.3rem;"></i>Payment History</h3>
                                <p class="stat-value" style="color:#4f8ef7;font-size:.95rem;">View all payments <i class="fa-solid fa-arrow-right" style="font-size:.8rem;"></i></p>
                            </div>
                        </div>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:1rem;">
                        <input type="text" id="cemet-fin-search" class="search-input" placeholder="Search name, company, invoice…" style="flex:1;min-width:200px;" oninput="MaterialFinance.renderTable('cemet')">
                        <input type="date" id="cemet-fin-date-from" class="search-input" style="width:auto;" onchange="MaterialFinance.renderTable('cemet')">
                        <span style="color:var(--text-secondary)">to</span>
                        <input type="date" id="cemet-fin-date-to" class="search-input" style="width:auto;" onchange="MaterialFinance.renderTable('cemet')">
                    </div>
                    <div class="recent-entries glass-card">
                        <div class="card-header">
                            <h2><i class="fa-solid fa-money-check-dollar"></i> Payment Status — Cement</h2>
                            <div style="display:flex;gap:.5rem;flex-wrap:wrap;">
                                <button class="btn btn-secondary btn-sm" onclick="MaterialFinance.printFinancialAnalysis('cemet')" style="white-space:nowrap;">
                                    <i class="fa-solid fa-print"></i> Print Report
                                </button>
                                <button class="btn btn-secondary btn-sm" onclick="MaterialFinance.openPaymentHistory('cemet')" style="white-space:nowrap;">
                                    <i class="fa-solid fa-clock-rotate-left"></i> Payment Report
                                </button>
                                <button class="btn btn-primary btn-sm" onclick="MaterialFinance.openPayAll('cemet')" style="background:#22c55e;border-color:#22c55e;white-space:nowrap;">
                                    <i class="fa-solid fa-money-bills"></i> Pay All
                                </button>
                            </div>
                        </div>
                        <div class="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Name / Invoice</th>
                                        <th>Company</th>
                                        <th>Location</th>
                                        <th>Qty / Price</th>
                                        <th>Total Cost</th>
                                        <th style="color:#22c55e;">Paid</th>
                                        <th style="color:#ef4444;">Balance</th>
                                        <th style="text-align:right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="cemet-fin-tbody"></tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div id="cemet-report-container" class="hidden">
                    <div class="stats-grid">
                        <div class="stat-card glass-card">
                            <div class="stat-icon" style="background:var(--accent-subtle);color:var(--accent-color);flex-shrink:0;"><i class="fa-solid fa-dollar-sign"></i></div>
                            <div class="stat-info">
                                <h3 id="cemet-report-title">Total Revenue</h3>
                                <p class="stat-value" id="cemet-report-total">$0.00</p>
                                <span class="stat-qty">USD</span>
                            </div>
                        </div>
                        <div class="stat-card glass-card sc-iqd">
                            <div class="stat-icon" style="background:rgba(245,158,11,.15);color:#f59e0b;flex-shrink:0;"><i class="fa-solid fa-coins"></i></div>
                            <div class="stat-info">
                                <h3>IQD Equivalent</h3>
                                <p class="stat-value-iqd" id="cemet-report-total-iqd">0 IQD</p>
                                <span class="stat-qty">Iraqi Dinar</span>
                            </div>
                        </div>
                        <div class="stat-card glass-card sc-qty">
                            <div class="stat-icon" style="background:rgba(16,185,129,.15);color:#10b981;flex-shrink:0;"><i class="fa-solid fa-weight-scale"></i></div>
                            <div class="stat-info">
                                <h3>Total Quantity</h3>
                                <p class="stat-value-qty" id="cemet-report-qty">0 tons</p>
                                <span class="stat-qty">tons</span>
                            </div>
                        </div>
                    </div>
                    <div class="search-container mt-4" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                        <input type="text" id="cemet-search" class="search-input" placeholder="Search..." autocomplete="off" style="flex:1;min-width:200px;">
                        <input type="date" id="cemet-date-from" class="search-input" onchange="renderModuleReport('cemet')" style="width:auto;">
                        <span style="color:var(--text-secondary)">to</span>
                        <input type="date" id="cemet-date-to" class="search-input" onchange="renderModuleReport('cemet')" style="width:auto;">
                    </div>
                    <div class="recent-entries glass-card mt-4">
                        <div class="card-header">
                            <h2>Entries</h2>
                            <div class="dashboard-actions">
                                <button class="btn btn-secondary btn-sm" onclick="printReport('cemet')"><i class="fa-solid fa-print"></i> Print Report</button>
                                <a href="api.php?action=export_csv&table=cemet" class="btn btn-primary btn-sm">Export to Excel</a>
                            </div>
                        </div>
                        <div class="table-responsive">
                            <table id="cemet-entries-table">
                                <thead id="cemet-table-head">
                                    <tr></tr>
                                </thead>
                                <tbody></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </section>

            <!-- ===== SHARED: MATERIAL PAYMENT HISTORY ===== -->
            <section id="mat-payment-history-view" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="MaterialFinance.backFromPaymentHistory()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span>Back to Financial Analysis</span>
                    </button>
                    <h2><i class="fa-solid fa-clock-rotate-left" style="color:#4f8ef7;margin-inline-end:.4rem;"></i>Payment History — <span id="mph-module-title"></span></h2>
                </div>
                <div class="stats-grid" style="margin-bottom:1.25rem;">
                    <div class="stat-card glass-card">
                        <div class="stat-info">
                            <h3><i class="fa-solid fa-receipt" style="color:#4f8ef7;margin-inline-end:.3rem;"></i>Total Payments</h3>
                            <p class="stat-value" id="mph-stat-count" style="font-size:1rem;">0</p>
                        </div>
                    </div>
                    <div class="stat-card glass-card">
                        <div class="stat-info">
                            <h3><i class="fa-solid fa-circle-check" style="color:#22c55e;margin-inline-end:.3rem;"></i>Total Paid</h3>
                            <p class="stat-value" id="mph-stat-total" style="color:#22c55e;font-size:1rem;">0 IQD</p>
                        </div>
                    </div>
                    <div class="stat-card glass-card">
                        <div class="stat-info">
                            <h3><i class="fa-solid fa-calendar-days" style="color:#f59e0b;margin-inline-end:.3rem;"></i>Latest Payment</h3>
                            <p class="stat-value" id="mph-stat-latest" style="font-size:1rem;">—</p>
                        </div>
                    </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:1rem;">
                    <input type="text" id="mph-search" class="search-input" placeholder="Search name, company, invoice…" style="flex:1;min-width:200px;" oninput="MaterialFinance.renderPaymentHistory()">
                    <input type="date" id="mph-date-from" class="search-input" style="width:auto;" onchange="MaterialFinance.renderPaymentHistory()">
                    <span style="color:var(--text-secondary)">to</span>
                    <input type="date" id="mph-date-to" class="search-input" style="width:auto;" onchange="MaterialFinance.renderPaymentHistory()">
                    <button class="btn btn-secondary btn-sm" onclick="MaterialFinance.printPaymentHistory()"><i class="fa-solid fa-print"></i> Print</button>
                </div>
                <div class="recent-entries glass-card">
                    <div class="card-header">
                        <h2><i class="fa-solid fa-list-check"></i> All Payments</h2>
                    </div>
                    <div class="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Payment Date</th>
                                    <th>Entry Name</th>
                                    <th>Company</th>
                                    <th>Location</th>
                                    <th>Qty / Unit Price</th>
                                    <th>Amount Paid</th>
                                    <th style="color:#22c55e;">IQD / USD</th>
                                    <th>Pay Invoice</th>
                                    <th>Note</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody id="mph-tbody"></tbody>
                        </table>
                    </div>
                </div>
            </section>

            <!-- ===== SHARED: MATERIAL FINANCE PAYMENTS VIEW ===== -->
            <section id="mat-payments-view" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="MaterialFinance.backToFinancial()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span>Back to Financial Analysis</span>
                    </button>
                    <h2><i class="fa-solid fa-money-bill-wave" style="color:#22c55e;margin-inline-end:.4rem;"></i>Payments — <span id="mat-pay-title"></span></h2>
                </div>
                <div id="mat-pay-entry-info" style="margin-bottom:.75rem;padding:.65rem 1rem;background:var(--card-bg);border-radius:10px;border:1px solid var(--border-color);font-size:.85rem;color:var(--text-secondary);"></div>
                <div style="display:flex;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem;">
                    <div class="cs-box" style="flex:1;min-width:140px;"><span class="cs-label">Total Cost</span><span class="cs-val" id="mat-pay-total">—</span></div>
                    <div class="cs-box" style="flex:1;min-width:140px;border-color:rgba(34,197,94,.3);background:rgba(34,197,94,.06);"><span class="cs-label" style="color:#22c55e;">Total Paid</span><span class="cs-val" id="mat-pay-paid" style="color:#22c55e;">—</span></div>
                    <div class="cs-box" style="flex:1;min-width:140px;border-color:rgba(239,68,68,.3);background:rgba(239,68,68,.06);"><span class="cs-label" style="color:#ef4444;">Balance Due</span><span class="cs-val" id="mat-pay-balance" style="color:#ef4444;">—</span></div>
                </div>
                <div class="card glass-card" style="margin-bottom:1.5rem;" id="mat-pay-form-card">
                    <div class="card-form-head">
                        <h3 style="margin:0;font-size:1rem;"><i class="fa-solid fa-plus"></i> Record Payment</h3>
                        <button class="btn btn-secondary btn-sm" id="mat-pay-cancel-edit-btn" onclick="MaterialFinance.cancelEditPayment()" style="display:none;">Cancel Edit</button>
                    </div>
                    <div class="data-form">
                        <div class="form-grid">
                            <div class="form-group"><label>Payment Date</label><input type="date" id="mat-pay-date"></div>
                            <div class="form-group">
                                <label>Amount</label>
                                <div class="price-currency-row">
                                    <input type="number" id="mat-pay-amount" step="0.01" min="0" placeholder="0.00">
                                    <select id="mat-pay-currency" class="currency-select">
                                        <option value="IQD">IQD ع.د</option>
                                        <option value="USD">$ USD</option>
                                    </select>
                                </div>
                            </div>
                            <div class="form-group"><label>Exchange Rate (Optional)</label><input type="number" id="mat-pay-exchange-rate" step="0.01" min="1" placeholder="e.g. 1480"></div>
                            <div class="form-group"><label>Invoice # (Optional)</label><input type="text" id="mat-pay-invoice" placeholder="e.g. INV-001"></div>
                            <div class="form-group"><label>Note (Optional)</label><input type="text" id="mat-pay-note" placeholder="Optional note"></div>
                        </div>
                        <div class="form-actions">
                            <div></div>
                            <button class="btn btn-primary" onclick="MaterialFinance.savePayment()"><i class="fa-solid fa-floppy-disk"></i> Save Payment</button>
                        </div>
                    </div>
                </div>
                <div class="recent-entries glass-card">
                    <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;">
                        <h2><i class="fa-solid fa-clock-rotate-left"></i> Payment History</h2>
                        <button class="btn btn-secondary btn-sm" onclick="MaterialFinance.printInvoice()" style="display:flex;align-items:center;gap:.4rem;">
                            <i class="fa-solid fa-print"></i> Print Invoice
                        </button>
                    </div>
                    <div class="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Amount</th>
                                    <th>In IQD / USD</th>
                                    <th>Invoice</th>
                                    <th>Note</th>
                                    <th style="text-align:right;">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="mat-pay-tbody"></tbody>
                        </table>
                    </div>
                </div>
            </section>

            <section id="users-module" class="view">
                <div class="module-app-header">
                    <button class="back-btn" onclick="goHome()">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        <span data-i18n="back_home">Back</span>
                    </button>
                    <h2><i class="fa-solid fa-users"></i> <span data-i18n="user_management">User Management</span></h2>
                </div>
                <div class="glass-card" style="max-width:520px;">
                    <form id="add-user-form">
                        <div class="form-grid form-grid-single">
                            <div class="form-group">
                                <label data-i18n="username">Username</label>
                                <input type="text" id="new-username" required autocomplete="off">
                            </div>
                            <div class="form-group">
                                <label data-i18n="password">Password</label>
                                <div style="position:relative;display:flex;align-items:center;">
                                    <input type="password" id="new-password" required autocomplete="new-password" style="padding-right:2.5rem;width:100%;">
                                    <button type="button" tabindex="-1" onclick="togglePw('new-password',this)" style="position:absolute;right:.6rem;background:none;border:none;cursor:pointer;color:var(--text-secondary);padding:.2rem;"><i class="fa-solid fa-eye"></i></button>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Confirm Password</label>
                                <div style="position:relative;display:flex;align-items:center;">
                                    <input type="password" id="new-password-confirm" required autocomplete="new-password" style="padding-right:2.5rem;width:100%;">
                                    <button type="button" tabindex="-1" onclick="togglePw('new-password-confirm',this)" style="position:absolute;right:.6rem;background:none;border:none;cursor:pointer;color:var(--text-secondary);padding:.2rem;"><i class="fa-solid fa-eye"></i></button>
                                </div>
                            </div>
                            <div class="form-group">
                                <label data-i18n="role">Role</label>
                                <select id="new-role">
                                    <option value="viewer" data-i18n="role_viewer">Viewer (Read Only)</option>
                                    <option value="editor" data-i18n="role_editor">Data Entry</option>
                                    <option value="admin" data-i18n="role_admin">Administrator</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-actions">
                            <div></div>
                            <button type="submit" class="btn btn-primary btn-sm" data-i18n="add_user_btn">Add User</button>
                        </div>
                    </form>
                </div>
                <div class="recent-entries glass-card mt-4">
                    <div class="card-header">
                        <h2>Baghdad Users</h2>
                    </div>
                    <div class="table-responsive">
                        <table id="users-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Username</th>
                                    <th>Password</th>
                                    <th>Role</th>
                                    <th style="text-align:center">Actions</th>
                                </tr>
                            </thead>
                            <tbody></tbody>
                        </table>
                    </div>
                </div>
            </section>

        </main>

        <!-- Mobile Bottom Nav -->
        <nav class="mobile-bottom-nav" id="mobile-bottom-nav">
            <button class="mobile-nav-item active" id="mob-nav-home" onclick="mobileNavTo('home')">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span data-i18n="home">Home</span>
            </button>
            <button class="mobile-nav-item" id="mob-nav-transport" onclick="mobileNavTo('transport')">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="1" y="3" width="15" height="13" rx="1" />
                    <path d="M16 8h4l3 5v4h-7V8z" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                </svg>
                <span data-i18n="general_transport">Transport</span>
            </button>
            <button class="mobile-nav-item" id="mob-nav-stone" onclick="mobileNavTo('stone')">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="12 2 2 7 2 17 12 22 22 17 22 7 12 2" />
                    <line x1="12" y1="22" x2="12" y2="12" />
                    <line x1="22" y1="7" x2="12" y2="12" />
                    <line x1="2" y1="7" x2="12" y2="12" />
                </svg>
                <span data-i18n="crushed_stone">Stone</span>
            </button>
            <button class="mobile-nav-item" id="mob-nav-menu" onclick="openMobileDrawer()">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="1" />
                    <circle cx="19" cy="12" r="1" />
                    <circle cx="5" cy="12" r="1" />
                </svg>
                <span data-i18n="more">More</span>
            </button>
        </nav>

    </div><!-- /.app-container -->

    <!-- ── Custom Dialog ── -->
    <div id="warn-dialog-backdrop" class="warn-dialog-backdrop" data-type="warn">
        <div class="warn-dialog-box" id="warn-dialog-box">
            <div class="warn-dialog-icon-wrap type-warn" id="warn-dialog-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
            <h3 class="warn-dialog-title" id="warn-dialog-title">Warning</h3>
            <p class="warn-dialog-msg" id="warn-dialog-msg"></p>
            <div class="warn-dialog-actions" id="warn-dialog-actions">
                <button class="btn btn-primary" id="warn-dialog-ok">OK</button>
            </div>
        </div>
    </div>

    <!-- Quick Payment Modal -->
    <div id="pay-modal-backdrop" class="warn-dialog-backdrop" style="display:none;">
        <div class="warn-dialog-box" style="max-width:420px;">
            <div class="warn-dialog-icon-wrap type-info" style="background:rgba(34,197,94,.15); color:#22c55e;"><i class="fa-solid fa-money-bill-wave"></i></div>
            <h3 class="warn-dialog-title" style="margin-bottom:.5rem;">Record Payment</h3>
            <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:1rem;">
                Paying debt for: <strong id="pay-modal-name" style="color:var(--accent-color);"></strong>
            </p>
            <p id="pay-modal-balance-info" style="font-size:0.9rem; margin-bottom:1.2rem; padding:0.6rem; background:rgba(249,115,22,.08); border-radius:8px; border:1px solid rgba(249,115,22,.15);"></p>
            <div style="display:flex; flex-direction:column; gap:1rem; text-align:start;">
                <div>
                    <label style="font-size:0.8rem; font-weight:600; margin-bottom:0.3rem; display:block;">Amount</label>
                    <div style="display:flex; gap:0.5rem; margin-bottom:0.8rem;">
                        <input type="number" id="pay-modal-amount" step="0.01" min="0" placeholder="Enter amount..." style="flex:1; padding:0.6rem; border-radius:8px; border:1px solid var(--border-color); background:var(--card-bg); font-size:1rem;">
                        <select id="pay-modal-currency" style="padding:0.6rem; border-radius:8px; border:1px solid var(--border-color); background:var(--card-bg);">
                            <option value="USD">USD $</option>
                            <option value="IQD">IQD د.ع</option>
                        </select>
                    </div>
                    <label style="font-size:0.8rem; font-weight:600; margin-bottom:0.3rem; display:block;">Exchange Rate (Optional)</label>
                    <input type="number" id="pay-modal-exchange-rate" step="0.01" placeholder="e.g. 1480" style="width:100%; padding:0.6rem; border-radius:8px; border:1px solid var(--border-color); background:var(--card-bg);">
                </div>
                <div>
                    <label style="font-size:0.8rem; font-weight:600; margin-bottom:0.3rem; display:block;">Invoice / Receipt #</label>
                    <input type="text" id="pay-modal-invoice" placeholder="Optional" style="width:100%; padding:0.6rem; border-radius:8px; border:1px solid var(--border-color); background:var(--card-bg);">
                </div>
                <div>
                    <label style="font-size:0.8rem; font-weight:600; margin-bottom:0.3rem; display:block;">Note</label>
                    <input type="text" id="pay-modal-note" placeholder="Optional" style="width:100%; padding:0.6rem; border-radius:8px; border:1px solid var(--border-color); background:var(--card-bg);">
                </div>
            </div>
            <div class="warn-dialog-actions" style="margin-top:1.2rem;">
                <button class="btn btn-secondary" id="pay-modal-cancel" style="min-width:100px;">Cancel</button>
                <button class="btn btn-primary" id="pay-modal-confirm" style="min-width:100px; background:#22c55e; border-color:#22c55e;"><i class="fa-solid fa-money-bill-wave"></i> Pay</button>
            </div>
        </div>
    </div>

    <!-- Notification Toast -->
    <div id="toast" class="toast hidden"></div>

    <!-- ── Scripts (reuse parent modules) ── -->
    <?php $v = time(); ?>
    <script src="../assets/js/lang.js?v=<?= $v ?>"></script>
    <script src="../assets/js/phrases.js?v=<?= $v ?>"></script>
    <script src="../assets/js/i18n-auto.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/number-format.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/utils.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/auth.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/theme.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/nav.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/data.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/forms.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/pagination.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/reports.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/archive.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/users.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/invoice.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/ledger.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/contraction.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/purchasing.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/material-finance.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/gasoline-accounting.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/home-flow.js?v=<?= $v ?>"></script>
    <!-- Boot -->
    <script>
        checkAuth();
    </script>
</body>

</html>