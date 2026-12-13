import { drawBoard } from './draw.js';

const grid = document.getElementById('grid');
const statusEl = document.getElementById('status');
const countEl = document.getElementById('count');
const renameDialog = document.getElementById('rename-dialog');
const renameForm = document.getElementById('rename-form');
const renameError = document.getElementById('rename-error');
const toast = document.getElementById('toast');

let designs = [];
let renaming = null;

// titles are typed by users
function escapeHtml(text) {
    return text.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => (toast.hidden = true), 2200);
}

async function api(url, options = {}) {
    const res = await fetch(url, {
        ...options,
        headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    });
    if (res.status === 401) {
        location.href = '/login';
        throw new Error('Please log in first.');
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'Something went wrong. Try again.');
    return body;
}

function card(design, i) {
    const link = `/studio?id=${design.id}`;
    return `
    <article class="card">
      <a class="card-art" href="${link}" aria-label="Open ${escapeHtml(design.title)}">
        ${drawBoard(design, { id: `card-${i}` })}
      </a>
      <div>
        <h3 title="${escapeHtml(design.title)}">${escapeHtml(design.title)}</h3>
        <p class="date">Edited ${dateFormat.format(new Date(design.updatedAt))}</p>
      </div>
      <div class="card-buttons">
        <a class="btn btn-dark" href="${link}">Open</a>
        <button class="text-btn" data-rename="${design.id}">Rename</button>
        <button class="text-btn" data-delete="${design.id}">Delete</button>
      </div>
    </article>`;
}

function render() {
  countEl.textContent = designs.length === 1 ? '1 set' : `${designs.length} sets`;
  statusEl.hidden = true;

  if (!designs.length) {
    grid.innerHTML = `
      <div class="empty">
        <p>No saved sets yet. Design one in the studio and press Save.</p>
        <a class="btn btn-dark" href="/studio">Start a set</a>
      </div>`;
    return;
  }
  grid.innerHTML = designs.map(card).join('');
}

async function load() {
  try {
    ({ designs } = await api('/api/designs'));
    render();
  } catch (err) {
    statusEl.textContent = err instanceof TypeError ? 'Could not reach the server.' : err.message;
  }
}

async function removeDesign(id) {
  const design = designs.find(d => d.id === id);
  if (!design || !confirm(`Delete "${design.title}"? This can't be undone.`)) return;
  try {
    await api(`/api/designs/${id}`, { method: 'DELETE' });
    designs = designs.filter(d => d.id !== id);
    render();
    showToast('Set deleted');
  } catch (err) {
    showToast(err.message);
  }
}

function openRename(id) {
  renaming = designs.find(d => d.id === id);
  if (!renaming) return;
  renameForm.elements.title.value = renaming.title;
  renameError.hidden = true;
  renameDialog.showModal();
  renameForm.elements.title.select();
}

grid.addEventListener('click', e => {
  const renameBtn = e.target.closest('[data-rename]');
  const deleteBtn = e.target.closest('[data-delete]');
  if (renameBtn) openRename(renameBtn.dataset.rename);
  if (deleteBtn) removeDesign(deleteBtn.dataset.delete);
});

renameForm.addEventListener('submit', async e => {
  e.preventDefault();
  const title = renameForm.elements.title.value.trim();
  if (!title) {
    renameError.textContent = 'Give your set a name.';
    renameError.hidden = false;
    return;
  }
  try {
    const { design } = await api(`/api/designs/${renaming.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
    designs = designs.map(d => (d.id === design.id ? design : d));
    renameDialog.close();
    render();
  } catch (err) {
    renameError.textContent = err.message;
    renameError.hidden = false;
  }
});

renameForm.querySelector('[data-close]').addEventListener('click', () => renameDialog.close());

load();