// ============================================================
//  users.js — User management (admin only)
// ============================================================

// Show/hide password toggle (input fields)
window.togglePw = function (inputId, btn) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    const isHidden = inp.type === 'password';
    inp.type = isHidden ? 'text' : 'password';
    const icon = btn.querySelector('i');
    if (icon) { icon.className = isHidden ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'; }
};

// Show/hide password cell in users table
window.togglePwCell = function (cellId, btn) {
    const cell = document.getElementById(cellId);
    if (!cell) return;
    const hidden = cell.style.filter !== 'none' && cell.style.filter !== '';
    cell.style.filter     = hidden ? 'none' : 'blur(4px)';
    cell.style.userSelect = hidden ? 'auto' : 'none';
    const icon = btn.querySelector('i');
    if (icon) { icon.className = hidden ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'; }
};

async function fetchUsers() {
    const resp = await fetch('api.php?action=get_users');
    const data = await resp.json();
    if (!data.success) return;
    const tbody = document.querySelector('#users-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    data.users.forEach(u => {
        const pwId  = `pw-cell-${u.id}`;
        const plain = u.password_plain || '—';
        const uname = u.username.replace(/'/g, "\\'").replace(/"/g, '&quot;');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${u.id}</td>
            <td>${u.username}</td>
            <td>
                <span id="${pwId}" style="letter-spacing:.12em;filter:blur(4px);user-select:none;transition:filter .2s;">${plain}</span>
                <button type="button" tabindex="-1" title="Show/Hide" onclick="togglePwCell('${pwId}',this)" style="background:none;border:none;cursor:pointer;color:var(--text-secondary);margin-left:.4rem;padding:.1rem .3rem;"><i class="fa-solid fa-eye"></i></button>
            </td>
            <td>${u.role}</td>
            <td style="text-align:center;white-space:nowrap;">
                <button class="action-btn" title="Edit" onclick="promptEditUser(${u.id},'${uname}','${u.role}')"><i class="fa-solid fa-pencil"></i></button>
                <button class="action-btn" title="Delete" onclick="deleteUser(${u.id})"><i class="fa-solid fa-trash"></i></button>
            </td>`;
        tbody.appendChild(tr);
    });
    const el = document.getElementById('stat-users-count');
    if (el) el.textContent = data.users.length;
}

window.deleteUser = function (id) {
    showConfirmDialog(
        t('confirm_delete_user') || 'Are you sure you want to delete this user?',
        async () => {
            const resp = await fetch('api.php?action=delete_user', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id })
            });
            const data = await resp.json();
            if (data.success) fetchUsers();
            else showWarnDialog(data.error || 'Failed to delete user.', 'danger');
        }
    );
};

window.promptEditUser = function (id, username, role) {
    const existing = document.getElementById('edit-user-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'edit-user-modal';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:9999;';
    overlay.innerHTML = `
        <div style="background:var(--card-bg);border:1px solid var(--border-color);border-radius:14px;padding:2rem;min-width:320px;max-width:440px;width:90%;">
            <h3 style="margin:0 0 1.4rem;font-size:1.1rem;"><i class="fa-solid fa-user-pen" style="margin-right:.5rem;color:var(--accent-color);"></i>Edit User</h3>
            <div class="form-group" style="margin-bottom:.9rem;">
                <label>Username</label>
                <input type="text" id="eu-username" value="${username}" style="width:100%;" autocomplete="off">
            </div>
            <div class="form-group" style="margin-bottom:.9rem;">
                <label>Role</label>
                <select id="eu-role" style="width:100%;padding:.55rem .75rem;border-radius:8px;border:1px solid var(--border-color);background:var(--card-bg);color:var(--text-primary);">
                    <option value="viewer" ${role==='viewer'?'selected':''}>Viewer (Read Only)</option>
                    <option value="editor" ${role==='editor'?'selected':''}>Data Entry</option>
                    <option value="admin"  ${role==='admin' ?'selected':''}>Administrator</option>
                </select>
            </div>
            <div class="form-group" style="margin-bottom:.9rem;">
                <label>New Password <span style="color:var(--text-secondary);font-weight:400;font-size:.8rem;">(leave blank to keep current)</span></label>
                <div style="position:relative;display:flex;align-items:center;">
                    <input type="password" id="eu-pw" style="padding-right:2.5rem;width:100%;" autocomplete="new-password" placeholder="••••••••">
                    <button type="button" tabindex="-1" onclick="togglePw('eu-pw',this)" style="position:absolute;right:.6rem;background:none;border:none;cursor:pointer;color:var(--text-secondary);padding:.2rem;"><i class="fa-solid fa-eye"></i></button>
                </div>
            </div>
            <div class="form-group" style="margin-bottom:1.4rem;">
                <label>Confirm Password</label>
                <div style="position:relative;display:flex;align-items:center;">
                    <input type="password" id="eu-pw2" style="padding-right:2.5rem;width:100%;" autocomplete="new-password" placeholder="••••••••">
                    <button type="button" tabindex="-1" onclick="togglePw('eu-pw2',this)" style="position:absolute;right:.6rem;background:none;border:none;cursor:pointer;color:var(--text-secondary);padding:.2rem;"><i class="fa-solid fa-eye"></i></button>
                </div>
            </div>
            <div id="eu-error" style="color:#f87171;font-size:.85rem;margin-bottom:.8rem;display:none;"></div>
            <div style="display:flex;gap:.75rem;justify-content:flex-end;">
                <button class="btn" onclick="document.getElementById('edit-user-modal').remove()" style="background:var(--bg-color);">Cancel</button>
                <button class="btn btn-primary" onclick="submitEditUser(${id})"><i class="fa-solid fa-floppy-disk" style="margin-right:.35rem;"></i>Save</button>
            </div>
        </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    document.getElementById('eu-username').focus();
};

window.submitEditUser = async function (id) {
    const username = document.getElementById('eu-username').value.trim();
    const role     = document.getElementById('eu-role').value;
    const pw       = document.getElementById('eu-pw').value;
    const pw2      = document.getElementById('eu-pw2').value;
    const err      = document.getElementById('eu-error');

    if (!username) { err.textContent = 'Username cannot be empty.'; err.style.display = 'block'; return; }
    if (pw && pw !== pw2) { err.textContent = 'Passwords do not match.'; err.style.display = 'block'; return; }
    err.style.display = 'none';

    const payload = { id, username, role };
    if (pw) payload.password = pw;

    const resp = await fetch('api.php?action=update_user', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (data.success) {
        document.getElementById('edit-user-modal').remove();
        showToast('User updated!');
        fetchUsers();
    } else {
        err.textContent = data.error || 'Failed to update user.';
        err.style.display = 'block';
    }
};

const addUserForm = document.getElementById('add-user-form');
if (addUserForm) {
    addUserForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('new-username').value.trim();
        const password = document.getElementById('new-password').value;
        const confirm  = document.getElementById('new-password-confirm')?.value;
        const role     = document.getElementById('new-role').value;

        if (confirm !== undefined && password !== confirm) {
            showWarnDialog('Passwords do not match.', 'danger');
            return;
        }

        const resp = await fetch('api.php?action=add_user', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, role })
        });
        const data = await resp.json();
        if (data.success) { addUserForm.reset(); fetchUsers(); showToast('User added!'); }
        else showWarnDialog(data.error || 'Failed to add user.', 'danger');
    });
}
