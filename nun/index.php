<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NUN Company — Select Branch</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css">
    <link rel="icon" type="image/jpeg" href="assets/img/logo.jpg">
    <link rel="stylesheet" href="assets/css/modules/lang-switch.css?v=<?= time() ?>">
    <!-- Kurdish and Arabic: right-to-left before the page is drawn -->
    <script>
        (function (lang) {
            if (lang === 'ku' || lang === 'ar') { document.documentElement.lang = lang; document.documentElement.dir = 'rtl'; }
        })(localStorage.getItem('lang'));
    </script>
    <style>
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
            --bg:      #080e1a;
            --surface: rgba(15,28,46,.65);
            --border:  rgba(255,255,255,.07);
            --text1:   #e8f0fe;
            --text2:   #7a91b0;
        }

        body {
            font-family: 'Inter', sans-serif;
            background: var(--bg);
            color: var(--text1);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            padding: 3rem 1rem 4rem;
            position: relative;
        }

        /* ── Animated background blobs ── */
        body::before, body::after {
            content: '';
            position: fixed;
            border-radius: 50%;
            filter: blur(120px);
            z-index: 0;
            pointer-events: none;
        }
        body::before {
            width: 600px; height: 600px;
            top: -200px; left: -150px;
            background: radial-gradient(circle, rgba(79,142,247,.18) 0%, transparent 70%);
            animation: pulse1 8s ease-in-out infinite alternate;
        }
        body::after {
            width: 500px; height: 500px;
            bottom: -150px; right: -100px;
            background: radial-gradient(circle, rgba(249,115,22,.15) 0%, transparent 70%);
            animation: pulse2 10s ease-in-out infinite alternate;
        }
        @keyframes pulse1 { from { transform: scale(1);   } to { transform: scale(1.2); } }
        @keyframes pulse2 { from { transform: scale(1.1); } to { transform: scale(0.9); } }

        /* ── Content wrapper ── */
        .hub { position: relative; z-index: 1; width: 100%; max-width: 820px; }

        /* ── Logo / Header ── */
        .hub-header {
            text-align: center;
            margin-bottom: 3.5rem;
        }
        .hub-logo {
            display: inline-flex; align-items: center; gap: .75rem;
            font-size: 1.5rem; font-weight: 900; letter-spacing: -.03em;
            color: var(--text1); margin-bottom: 1.25rem;
        }
        .hub-logo-img {
            max-width: 160px;
            height: auto;
            border-radius: 12px;
            box-shadow: 0 8px 32px rgba(0,0,0,.15);
        }
        .hub-title {
            font-size: clamp(2rem, 5vw, 3rem);
            font-weight: 900;
            letter-spacing: -.04em;
            line-height: 1.1;
            background: linear-gradient(135deg, #4f8ef7 0%, #7c5df9 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }
        .hub-subtitle {
            margin-top: .75rem;
            font-size: .95rem;
            color: var(--text2);
            font-weight: 400;
            letter-spacing: .01em;
        }

        /* ── Branch cards ── */
        .branches {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1.5rem;
        }
        @media (max-width: 600px) { .branches { grid-template-columns: 1fr; } }

        .branch-card {
            position: relative;
            background: var(--surface);
            backdrop-filter: blur(20px) saturate(160%);
            -webkit-backdrop-filter: blur(20px) saturate(160%);
            border: 1px solid var(--border);
            border-radius: 20px;
            padding: 2.25rem 2rem;
            cursor: pointer;
            text-decoration: none;
            color: inherit;
            display: block;
            transition: transform .25s cubic-bezier(.22,1,.36,1), border-color .25s ease, box-shadow .25s ease;
            overflow: hidden;
        }
        .branch-card:hover {
            transform: translateY(-6px);
            box-shadow: 0 20px 60px rgba(0,0,0,.4);
        }

        /* Erbil — blue */
        .branch-erbil { border-color: rgba(79,142,247,.2); }
        .branch-erbil:hover { border-color: rgba(79,142,247,.5); box-shadow: 0 20px 60px rgba(79,142,247,.18); }
        .branch-erbil .card-glow { background: radial-gradient(ellipse at top left, rgba(79,142,247,.15), transparent 65%); }
        .branch-erbil .card-icon-bg { background: linear-gradient(135deg, #4f8ef7, #6366f1); box-shadow: 0 8px 28px rgba(79,142,247,.4); }
        .branch-erbil .card-arrow { color: #4f8ef7; }
        .branch-erbil .card-badge { background: rgba(79,142,247,.12); border-color: rgba(79,142,247,.25); color: #4f8ef7; }

        /* Baghdad — orange */
        .branch-baghdad { border-color: rgba(249,115,22,.2); }
        .branch-baghdad:hover { border-color: rgba(249,115,22,.5); box-shadow: 0 20px 60px rgba(249,115,22,.18); }
        .branch-baghdad .card-glow { background: radial-gradient(ellipse at top left, rgba(249,115,22,.15), transparent 65%); }
        .branch-baghdad .card-icon-bg { background: linear-gradient(135deg, #f97316, #fbbf24); box-shadow: 0 8px 28px rgba(249,115,22,.4); }
        .branch-baghdad .card-arrow { color: #f97316; }
        .branch-baghdad .card-badge { background: rgba(249,115,22,.12); border-color: rgba(249,115,22,.25); color: #f97316; }

        .card-glow {
            position: absolute; inset: 0; border-radius: inherit;
            pointer-events: none; z-index: 0;
        }
        .card-content { position: relative; z-index: 1; }

        .card-top {
            display: flex; justify-content: space-between; align-items: flex-start;
            margin-bottom: 1.5rem;
        }
        .card-icon-bg {
            width: 56px; height: 56px; border-radius: 16px;
            display: flex; align-items: center; justify-content: center;
            font-size: 1.75rem;
        }
        .card-arrow {
            width: 36px; height: 36px;
            border: 1.5px solid currentColor;
            border-radius: 50%;
            display: flex; align-items: center; justify-content: center;
            opacity: .5;
            transition: opacity .2s, transform .2s;
        }
        .branch-card:hover .card-arrow { opacity: 1; transform: translate(3px,-3px); }

        .card-badge {
            display: inline-flex; align-items: center; gap: .35rem;
            border: 1px solid; border-radius: 99px;
            padding: .2rem .65rem;
            font-size: .68rem; font-weight: 700;
            text-transform: uppercase; letter-spacing: .08em;
            margin-bottom: .75rem;
        }
        .card-name {
            font-size: 1.5rem; font-weight: 800;
            letter-spacing: -.03em; line-height: 1.15;
            margin-bottom: .5rem;
        }
        .card-desc {
            font-size: .875rem; color: var(--text2);
            line-height: 1.6; margin-bottom: 1.5rem;
        }
        .card-pills {
            display: flex; gap: .5rem; flex-wrap: wrap;
        }
        .pill {
            background: rgba(255,255,255,.05);
            border: 1px solid rgba(255,255,255,.08);
            border-radius: 99px;
            padding: .2rem .65rem;
            font-size: .75rem; color: var(--text2);
        }

        /* ── Footer ── */
        .hub-footer {
            text-align: center;
            margin-top: 2.5rem;
            font-size: .78rem;
            color: var(--text2);
            opacity: .6;
        }

        /* ── Language switcher (buttons: lang-switch.css) ── */
        .lang-switcher {
            position: absolute;
            top: 1.25rem;
            inset-inline-end: 1.25rem;
            width: 250px;
            z-index: 100;
        }
        /* No room beside the logo: put it above */
        @media (max-width: 720px) {
            .lang-switcher { position: relative; inset: 0; margin-bottom: 2rem; }
        }

        /* ── Right-to-left (Kurdish, Arabic) ── */
        [dir="rtl"] *          { letter-spacing: 0 !important; }   /* the script is joined */
        [dir="rtl"] .hub-title { line-height: 1.5; }               /* room for letters below the line */
        [dir="rtl"] .card-arrow svg { transform: scaleX(-1); }
    </style>
</head>
<body>

<div class="lang-switcher">
    <div class="lang-switch" role="group" data-lang-switch></div>
</div>

<div class="hub">

    <!-- Header -->
    <div class="hub-header">
        <div class="hub-logo">
            <img src="assets/img/logo.jpg" alt="NUN Company" class="hub-logo-img">
        </div>
        <h1 class="hub-title" data-i18n="hub_title">Select Branch</h1>
        <p class="hub-subtitle" data-i18n="hub_subtitle">Choose your construction branch to continue</p>
    </div>

    <!-- Branch Cards -->
    <div class="branches">

        <!-- Erbil Construction -->
        <a class="branch-card branch-erbil" href="erbil/index.php">
            <div class="card-glow"></div>
            <div class="card-content">
                <div class="card-top">
                    <div class="card-icon-bg"><i class="fa-solid fa-mountain"></i></div>
                    <div class="card-arrow">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                    </div>
                </div>
                <div class="card-badge" data-i18n="erbil_badge"><i class="fa-solid fa-circle" style="font-size:8px;color:#4f8ef7"></i> Erbil Branch</div>
                <div class="card-name" data-i18n="erbil_name">Erbil Construction</div>
                <p class="card-desc" data-i18n="erbil_desc">Manage transport and stone operations for the Erbil region. Full reporting, invoicing, and user management.</p>
                <div class="card-pills">
                    <span class="pill"><i class="fa-solid fa-truck"></i> <span data-i18n="transport">Transport</span></span>
                    <span class="pill"><i class="fa-solid fa-cubes"></i> <span data-i18n="stone">Stone</span></span>
                    <span class="pill"><i class="fa-solid fa-gas-pump"></i> <span data-i18n="gasoline">Gasoline</span></span>
                    <span class="pill"><i class="fa-solid fa-chart-pie"></i> <span data-i18n="reports">Reports</span></span>
                </div>
            </div>
        </a>

        <!-- Baghdad Construction -->
        <a class="branch-card branch-baghdad" href="baghdad/index.php">
            <div class="card-glow"></div>
            <div class="card-content">
                <div class="card-top">
                    <div class="card-icon-bg"><i class="fa-solid fa-city"></i></div>
                    <div class="card-arrow">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                    </div>
                </div>
                <div class="card-badge" data-i18n="baghdad_badge"><i class="fa-solid fa-circle" style="font-size:8px;color:#f97316"></i> Baghdad Branch</div>
                <div class="card-name" data-i18n="baghdad_name">Baghdad Construction</div>
                <p class="card-desc" data-i18n="baghdad_desc">Manage transport and stone operations for the Baghdad region. Completely separate data and user accounts.</p>
                <div class="card-pills">
                    <span class="pill"><i class="fa-solid fa-truck"></i> <span data-i18n="transport">Transport</span></span>
                    <span class="pill"><i class="fa-solid fa-cubes"></i> <span data-i18n="stone">Stone</span></span>
                    <span class="pill"><i class="fa-solid fa-chart-pie"></i> <span data-i18n="reports">Reports</span></span>
                </div>
            </div>
        </a>

    </div>

    <div class="hub-footer" data-i18n="hub_footer">
        LogisticsPro Management System &nbsp;·&nbsp; NUN Company © 2026
    </div>

</div>

<?php $v = time(); // new address each load, so browsers never keep an old file ?>
<script src="assets/js/lang.js?v=<?= $v ?>"></script>
<script src="assets/js/phrases.js?v=<?= $v ?>"></script>
<script src="assets/js/i18n-auto.js?v=<?= $v ?>"></script>
</body>
</html>
