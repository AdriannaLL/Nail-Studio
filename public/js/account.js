const accountBtn = document.getElementById('account-btn');
const menu = document.getElementById('account-menu');
const nameEl = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout');

async function loadUser() {
    const res = await fetch('/api/auth/me');
    if (res.status === 401) {
        location.href = '/login';
        return;
    }
    const { user } = await res.json();
    nameEl.textContent = user.username;
}

function toggleMenu(open = menu.hidden) {
    menu.hidden = !open;
    accountBtn.setAttribute('aria-expanded', String(open));
}

accountBtn.addEventListener('click', () => toggleMenu());

// close on outside click
document.addEventListener('click', e => {
    if (!menu.hidden && !e.target.closest('.account')) toggleMenu(false);
});

menu.addEventListener('click', e => {
    if (e.target.closest('.menu-link')) toggleMenu(false);
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) toggleMenu(false);
});

logoutBtn.addEventListener('click', async() => {
    logoutBtn.disabled = true;
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    location.href = '/login';
});

loadUser();