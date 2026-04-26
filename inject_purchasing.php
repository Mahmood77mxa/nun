<?php
$targets = ['erbil/index.php', 'baghdad/index.php'];
$moduleHtml = file_get_contents('purchasing_html.txt');

$navHtml = '<li data-target="purchasing-module" onclick="openModule(\'purchasing\')"><i class="fa-solid fa-truck-fast" style="margin-right:.4rem;"></i><span data-i18n="purchasing">Purchasing</span></li>';

$cardHtml = '
                            <!-- Purchasing Card -->
                            <div class="module-card" style="background:linear-gradient(135deg,rgba(16,185,129,.12),rgba(5,150,105,.06));border:1px solid rgba(16,185,129,.25);" onclick="openModule(\'purchasing\')">
                                <div class="mc-glow" style="background:radial-gradient(circle at 30% 30%,rgba(16,185,129,.3),transparent 65%);"></div>
                                <div class="mc-arrow">→</div>
                                <div class="mc-icon" style="color:#10b981;"><i class="fa-solid fa-truck-fast"></i></div>
                                <h2 data-i18n="purchasing">Purchasing</h2>
                                <p>Cement & material purchasing contracts — track 70% upfront payments and 30% debt withheld for suppliers.</p>
                                <div class="mc-stats">
                                    <div class="mc-stat"><span id="stat-purchasing-contracts">—</span><span>Contracts</span></div>
                                </div>
                            </div>
';

foreach ($targets as $f) {
    $html = file_get_contents($f);
    if (strpos($html, 'purchasing-module') !== false) {
        echo "Already injected in $f\n";
        continue;
    }
    
    // 1. Nav
    $html = str_replace('</ul>', "    " . $navHtml . "\n            </ul>", $html);
    
    // 2. Card
    $html = str_replace('</div>
                    </div>
                </div>
            </section>', $cardHtml . '                        </div>
                    </div>
                </div>
            </section>', $html);
            
    // 3. Section HTML (It is before <section id="users-module" class="view">)
    $html = str_replace('<section id="users-module" class="view">', $moduleHtml . "\n\n            <section id=\"users-module\" class=\"view\">", $html);
    
    // 4. JS Script
    $html = str_replace('<script src="../assets/js/modules/contraction.js?v=<?= $v ?>"></script>', '<script src="../assets/js/modules/contraction.js?v=<?= $v ?>"></script>
    <script src="../assets/js/modules/purchasing.js?v=<?= $v ?>"></script>', $html);
    
    file_put_contents($f, $html);
    echo "Injected $f\n";
}
