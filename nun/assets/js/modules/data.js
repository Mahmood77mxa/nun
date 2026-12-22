// ============================================================
//  data.js — Data fetching, exchange rate, autocomplete
// ============================================================

// ---- Fetch entries for a module ----
async function fetchModuleData(mod) {
    try {
        const resp = await fetch(`api.php?action=get_data&table=${mod}`);
        const data = await resp.json();
        if (data.error === 'Unauthorized') { location.reload(); return; }
        if (data.success) {
            moduleState[mod].entries    = data.entries;
            moduleState[mod].savedNames = [...new Set(data.entries.map(e => e.name))];
            populateNameDropdown(mod);
            if (moduleState[mod].reportMode === 'yearly') renderYearlyReport(mod);
            else renderModuleReport(mod);
            if (typeof loadModuleStats === 'function') loadModuleStats(mod);
        }
    } catch (e) { console.error('Fetch', e); }
}

function populateNameDropdown(mod) {
    let idMap = { transport: 'name-selector', stone: 'stone-name-selector', gasoline: 'gasoline-name-selector' };
    const sel = document.getElementById(idMap[mod] || `${mod}-name-selector`);
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = `<option value="">${t('select_name_desc')}</option>`;
    moduleState[mod].savedNames.forEach(n => {
        const opt = document.createElement('option');
        opt.value = n; opt.textContent = n;
        sel.appendChild(opt);
    });
    if (moduleState[mod].savedNames.includes(current)) sel.value = current;
}

// ---- Autocomplete ----
function setupAutocomplete(inputId, suggestId, mod) {
    const inp  = document.getElementById(inputId);
    const list = document.getElementById(suggestId);
    if (!inp || !list) return;

    function showSuggestions() {
        list.innerHTML = '';
        const q = inp.value.toLowerCase();
        const filtered = moduleState[mod].savedNames.filter(n => n.toLowerCase().includes(q));
        if (filtered.length) {
            filtered.forEach(n => {
                const li = document.createElement('li');
                li.textContent = n;
                li.addEventListener('mousedown', () => { inp.value = n; list.classList.add('hidden'); });
                list.appendChild(li);
            });
            list.classList.remove('hidden');
        } else {
            list.classList.add('hidden');
        }
    }

    inp.addEventListener('focus', showSuggestions);
    inp.addEventListener('input', showSuggestions);
    inp.addEventListener('blur', () => setTimeout(() => list.classList.add('hidden'), 150));
}
setupAutocomplete('name',          'name-suggestions',          'transport');
setupAutocomplete('stone-name',    'stone-name-suggestions',    'stone');
setupAutocomplete('gasoline-name', 'gasoline-name-suggestions', 'gasoline');
setupAutocomplete('additives-name','additives-name-suggestions','additives');
setupAutocomplete('cemet-name',    'cemet-name-suggestions',    'cemet');

