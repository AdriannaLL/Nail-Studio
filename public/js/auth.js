import { drawBoard } from './draw.js';
import { newDesign } from './design.js';

const form = document.getElementById('auth-form');
const errorEl = document.getElementById('error');
const button = form.querySelector('button[type="submit"]');
const mode = form.dataset.mode;

// sample set on top
const sample = newDesign();
sample.length = 30;
['#f2d6c9', '#e8b4b8', '#c93d6b', '#e8b4b8', '#f2d6c9'].forEach((color, i) => {
    sample.nails[i].color = color;
    sample.nails[i].tip = { style: 'almond', color: '#fbf8f4', shift: 0 };
});
sample.nails[2].tip = null;
sample.nails[2].finish = 'chrome';
document.getElementById('art').innerHTML = drawBoard(sample, { id: 'art' });

function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
}

form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));

    if (!data.username.trim() || !data.password) {
        return showError('Enter a username and password.');
    }
    if (mode === 'signup' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
        return showError('Enter a valid email.');
    }
    if (mode === 'signup' && data.password !== data.confirm) {
        return showError('Passwords do not match.');
    }

    button.disabled = true;
    showError('');

    try {
        const res = await fetch(`/api/auth/${mode}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: data.username, email: data.email, password: data.password }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || 'Something went wrong. Try again.');
        location.href = '/studio';
    } catch (err) {
        showError(err instanceof TypeError ? 'Could not reach the server. Try again.' : err.message);
        button.disabled = false;
    }
});