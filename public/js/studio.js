import { SHAPES, LENGTHS, TIPS, MIN_LENGTH, MAX_LENGTH, MIN_SHIFT, MAX_SHIFT, nailPath, nailHeight, freeEdge } from './shapes.js';
import { FINISHES, FINISH_BY_ID } from './finishes.js';
import { CHARMS, CHARM_GROUPS, findCharm } from './charms.js';
import { PALETTE, TIP_COLORS } from './palette.js';
import { FINGER_NAMES, newDesign, newNail, newCharm, copyNail, makeId } from './design.js';
import { drawBoard, drawStage, drawMiniNail, drawCharmIcon } from './draw.js';
import { createHistory } from './history.js';
import { exportImage } from './exportImage.js';
import { cleanHex } from './colors.js';
import { colorPicker, watchPickers } from './colorPicker.js';

const boardEl = document.getElementById('board');
const stageEl = document.getElementById('stage');
const panelEl = document.getElementById('panel');
const tabsEl = document.getElementById('tabs');
const charmBar = document.getElementById('charm-bar');
const nailName = document.getElementById('nail-name');
const undoBtn = document.getElementById('undo');
const redoBtn = document.getElementById('redo');
const saveBtn = document.getElementById('save');
const saveDialog = document.getElementById('save-dialog');
const saveForm = document.getElementById('save-form');
const saveError = document.getElementById('save-error');
const toast = document.getElementById('toast');

let design = newDesign();
let current = 2;
let picked = null;
let tab = 'ai';
let charmPickerOpen = false;
let history = createHistory(design);

// saved set info
let savedId = new URLSearchParams(location.search).get('id');
let title = 'Untitled set';
let unsaved = false;

// ai box
const IDEAS = [
    'Glazed donut chrome, short almond',
    'Red cat-eye coffin with gold charms',
    'Baby pink with thin white french tips',
    'Beach vacation, ocean blue and seashells',
    'Black and silver stiletto, edgy',
];
let aiPrompt = '';
let aiPhoto = null;
let aiBusy = false;
let aiNote = '';
let aiError = '';

const nail = () => design.nails[current];
const pickedCharm = () => (picked == null ? null : nail().charms[picked] || null);

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const wrap = deg => ((((deg + 180) % 360) + 360) % 360) - 180;

function save() {
    history.save(design);
    markUnsaved();
    render();
}

function markUnsaved() {
    unsaved = true;
    saveBtn.textContent = 'Save';
}

// html helpers
function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

function chip(action, value, label, active) {
    return `<button class="chip ${active ? 'active' : ''}" data-action="${action}" data-value="${value}">${label}</button>`;
}

function swatch(action, color, active) {
    return `<button class="swatch ${active ? 'active' : ''}" style="--c:${color}" data-action="${action}" data-value="${color}" aria-label="${color}"></button>`;
}

// panel tabs
const panels = {
        ai() {
            const photo = aiPhoto ? `
      <div class="ai-photo">
        <img src="${aiPhoto.url}" alt="Your inspo photo">
        <button class="text-btn" data-action="ai-remove-photo">Remove</button>
      </div>` : `
      <label class="btn ai-upload">
        Add a photo
        <input type="file" id="ai-file" accept="image/jpeg,image/png,image/webp" hidden>
      </label>`;

            return `
      <section class="group">
        <h3>Describe your set</h3>
        <textarea class="ai-prompt" id="ai-prompt" rows="3" maxlength="500"
          placeholder="Short almond, baby pink with white french tips and a gold heart on the ring finger">${escapeHtml(aiPrompt)}</textarea>
        <div class="chips" data-scroll="ideas">${IDEAS.map(idea => chip('ai-idea', idea, idea, idea === aiPrompt)).join('')}</div>
      </section>
      <section class="group">
        <h3>Inspo photo <small>Optional</small></h3>
        ${photo}
        <p class="hint">Your photo is only used to make the set. It is not saved.</p>
      </section>
      ${aiError ? `<p class="form-error" role="alert">${escapeHtml(aiError)}</p>` : ''}
      ${aiNote ? `<p class="ai-note">${escapeHtml(aiNote)}</p>` : ''}
      <button class="btn btn-dark ai-go" data-action="ai-make" ${aiBusy ? 'disabled' : ''}>${aiBusy ? 'Making your set...' : 'Make my set'}</button>`;
  },

  shape() {
    const length = freeEdge(design.length);
    const shapeChips = SHAPES.map(s => `
      <button class="chip chip-shape ${s.id === design.shape ? 'active' : ''}" data-action="shape" data-value="${s.id}">
        <svg viewBox="-8 -8 116 ${nailHeight('medium') + 16}"><path d="${nailPath(s.id, 'medium')}"/></svg>
        ${s.label}
      </button>`).join('');

    return `
      <section class="group">
        <h3>Shape <small>All nails</small></h3>
        <div class="chips" data-scroll="shapes">${shapeChips}</div>
      </section>
      <section class="group">
        <h3>Length <small>All nails</small></h3>
        <div class="chips" data-scroll="lengths">${LENGTHS.map(l => chip('length', l.edge, l.label, l.edge === length)).join('')}</div>
        <input type="range" class="length-slider" min="${MIN_LENGTH}" max="${MAX_LENGTH}" step="1" value="${length}" data-input="length" aria-label="Length">
      </section>`;
  },

  color() {
    const n = nail();
    const rows = PALETTE.map((group, i) => `
      <div class="swatch-row">
        <span class="row-label">${group.name}</span>
        <div class="swatches" data-scroll="palette-${i}">${group.colors.map(c => swatch('color', c, c === n.color)).join('')}</div>
      </div>`).join('');

    return `
      <section class="group">
        <h3>Polish <small>${FINGER_NAMES[n.finger]}</small></h3>
        ${rows}
        <h3>Custom</h3>
        ${colorPicker('color', n.color)}
        <button class="btn" data-action="color-all">Use on all nails</button>
      </section>`;
  },

  finish() {
    const n = nail();
    const finish = FINISH_BY_ID[n.finish];
    const accent = n.accent || finish.accent;

    const cards = FINISHES.map(f => {
      const preview = { ...n, finish: f.id, accent: f.id === n.finish ? n.accent : null, tip: null, charms: [] };
      return `<button class="finish-card ${f.id === n.finish ? 'active' : ''}" data-action="finish" data-value="${f.id}">
        ${drawMiniNail(preview, design.shape, `preview-${f.id}`)}
        <span>${f.label}</span>
      </button>`;
    }).join('');

    const accentPicker = finish.accentLabel ? `
      <section class="group">
        <h3>${finish.accentLabel}</h3>
        <div class="swatches" data-scroll="accent">${finish.accents.map(c => swatch('accent', c, c === accent)).join('')}</div>
        ${colorPicker('accent', accent)}
      </section>` : '';

    return `
      <section class="group">
        <h3>Finish <small>${FINGER_NAMES[n.finger]}</small></h3>
        <div class="finish-grid">${cards}</div>
      </section>
      ${accentPicker}
      <button class="btn" data-action="finish-all">Use on all nails</button>`;
  },

  tip() {
    const n = nail();
    const style = n.tip ? n.tip.style : 'none';
    const color = n.tip ? n.tip.color : TIP_COLORS[0];

    return `
      <section class="group">
        <h3>French tip <small>${FINGER_NAMES[n.finger]}</small></h3>
        <div class="chips" data-scroll="tips">
          ${chip('tip', 'none', 'None', style === 'none')}
          ${TIPS.map(t => chip('tip', t.id, t.label, t.id === style)).join('')}
        </div>
      </section>
      ${n.tip ? `
      <section class="group">
        <h3>Tip height</h3>
        <p class="hint">Slide right to bring the tip further down the nail.</p>
        <input type="range" class="tip-slider" min="${MIN_SHIFT}" max="${MAX_SHIFT}" step="1" value="${n.tip.shift || 0}" data-input="tip-shift" aria-label="Tip height">
      </section>` : ''}
      <section class="group">
        <h3>Tip color</h3>
        <div class="swatches" data-scroll="tip-colors">${TIP_COLORS.map(c => swatch('tip-color', c, n.tip && c === color)).join('')}</div>
        ${colorPicker('tip-color', color)}
        <button class="btn" data-action="tip-all">Use on all nails</button>
      </section>`;
  },

  charms() {
    const groups = CHARM_GROUPS.map(group => {
      const items = CHARMS.filter(c => c.group === group).map(c => `
        <button class="charm" data-action="add-charm" data-value="${c.id}" title="${c.name}">
          ${drawCharmIcon(c, c.color, `icon-${c.id}`)}
          <span>${c.name}</span>
        </button>`).join('');
      return `<section class="group"><h3>${group}</h3><div class="charm-grid">${items}</div></section>`;
    }).join('');

    const item = pickedCharm();
    const custom = item && charmPickerOpen ? `
      <section class="group">
        <h3>${findCharm(item.type).name} color</h3>
        ${colorPicker('charm-color', item.color)}
      </section>` : '';

    return `${custom}<p class="hint">Tap to add to the ${FINGER_NAMES[nail().finger].toLowerCase()} nail. Drag to move.</p>${groups}`;
  },
};

// rendering
function showBoard() {
  boardEl.innerHTML = drawBoard(design, { selected: current, clickable: true });
}

function showStage() {
  stageEl.innerHTML = drawStage(design, current, picked);
  nailName.textContent = `${FINGER_NAMES[nail().finger]} nail`;
}

function showPanel() {
  const scrolls = [...panelEl.querySelectorAll('[data-scroll]')].map(el => [el.dataset.scroll, el.scrollLeft]);
  const top = panelEl.scrollTop;

  panelEl.innerHTML = panels[tab]();

  scrolls.forEach(([key, left]) => {
    const el = panelEl.querySelector(`[data-scroll="${key}"]`);
    if (el) el.scrollLeft = left;
  });
  panelEl.scrollTop = top;
  tabsEl.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.value === tab));
}

function showCharmBar() {
  const item = pickedCharm();
  charmBar.hidden = !item;
  if (!item) return;

  const info = findCharm(item.type);
  charmBar.innerHTML = `
    <div class="bar-row">
      <strong>${info.name}</strong>
      <div class="swatches bar-swatches" data-scroll="charm-colors">
        <button class="swatch swatch-custom ${charmPickerOpen ? 'active' : ''}" data-action="charm-custom" aria-label="Custom color" title="Custom color"></button>
        ${info.colors.map(c => swatch('charm-color', c, c === item.color)).join('')}
      </div>
      <div class="bar-buttons">
        <button class="icon-btn small" data-action="charm-back" title="Send back" aria-label="Send back">
          <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="m6 13 6 6 6-6"/></svg>
        </button>
        <button class="icon-btn small" data-action="charm-front" title="Bring forward" aria-label="Bring forward">
          <svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>
        </button>
        <button class="icon-btn small" data-action="charm-copy" title="Duplicate" aria-label="Duplicate">
          <svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>
        </button>
        <button class="icon-btn small" data-action="charm-delete" title="Delete" aria-label="Delete">
          <svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/></svg>
        </button>
      </div>
    </div>
    <div class="sliders">
      <label>Size <input type="range" min="0.05" max="0.9" step="0.01" value="${item.size}" data-input="charm-size"></label>
      <label>Rotate <input type="range" min="-180" max="180" step="1" value="${item.rotation}" data-input="charm-turn"></label>
    </div>`;
}

function syncSliders() {
  const item = pickedCharm();
  if (!item) return;
  const size = charmBar.querySelector('[data-input="charm-size"]');
  const turn = charmBar.querySelector('[data-input="charm-turn"]');
  if (size) size.value = item.size;
  if (turn) turn.value = item.rotation;
}

function render() {
  showBoard();
  showStage();
  showPanel();
  showCharmBar();
  undoBtn.disabled = !history.canUndo();
  redoBtn.disabled = !history.canRedo();
}

// buttons
function moveCharm(step) {
  const list = nail().charms;
  const to = picked + step;
  if (picked == null || to < 0 || to >= list.length) return;
  [list[picked], list[to]] = [list[to], list[picked]];
  picked = to;
  save();
}

function restore(snapshot) {
  if (!snapshot) return;
  design = snapshot;
  picked = null;
  markUnsaved();
  render();
}

// saving
function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => (toast.hidden = true), 2200);
}

function showSaved() {
  unsaved = false;
  saveBtn.textContent = 'Saved';
  document.title = `${title} | Nail Studio`;
}

async function sendDesign(name) {
  const res = await fetch(savedId ? `/api/designs/${savedId}` : '/api/designs', {
    method: savedId ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...design, title: name }),
  });
  if (res.status === 401) {
    location.href = '/login';
    return;
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Could not save. Try again.');

  savedId = body.design.id;
  title = body.design.title;
  window.history.replaceState(null, '', `/studio?id=${savedId}`);
  showSaved();
  showToast(`Saved "${title}"`);
}

async function saveSet() {
  // first save asks for a name
  if (!savedId) {
    saveForm.elements.title.value = title;
    saveError.hidden = true;
    saveDialog.showModal();
    saveForm.elements.title.select();
    return;
  }
  saveBtn.disabled = true;
  try {
    await sendDesign(title);
  } catch (err) {
    showToast(err instanceof TypeError ? 'Could not reach the server.' : err.message);
  } finally {
    saveBtn.disabled = false;
  }
}

saveForm.addEventListener('submit', async e => {
  e.preventDefault();
  const name = saveForm.elements.title.value.trim();
  if (!name) {
    saveError.textContent = 'Give your set a name.';
    saveError.hidden = false;
    return;
  }
  const submit = saveForm.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    await sendDesign(name);
    saveDialog.close();
  } catch (err) {
    saveError.textContent = err instanceof TypeError ? 'Could not reach the server.' : err.message;
    saveError.hidden = false;
  } finally {
    submit.disabled = false;
  }
});

saveForm.querySelector('[data-close]').addEventListener('click', () => saveDialog.close());

async function loadSet() {
  const res = await fetch(`/api/designs/${encodeURIComponent(savedId)}`);
  if (res.status === 401) {
    location.href = '/login';
    return;
  }
  if (!res.ok) {
    savedId = null;
    window.history.replaceState(null, '', '/studio');
    showToast('That design was not found.');
    return;
  }
  const { design: saved } = await res.json();
  design = { shape: saved.shape, length: saved.length, nails: saved.nails };
  title = saved.title;
  history = createHistory(design);
  picked = null;
  render();
  showSaved();
}

// ai set maker
async function shrinkPhoto(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 768 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const url = canvas.toDataURL('image/jpeg', 0.85);
  return { url, mimeType: 'image/jpeg', data: url.split(',')[1] };
}

async function addPhoto(file) {
  aiError = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    aiError = 'Photo must be a JPG, PNG or WebP.';
  } else if (file.size > 15 * 1024 * 1024) {
    aiError = 'That photo is too big. Try one under 15 MB.';
  } else {
    try {
      aiPhoto = await shrinkPhoto(file);
    } catch {
      aiError = 'Could not read that photo. Try another one.';
    }
  }
  showPanel();
}

async function makeSet() {
  if (aiBusy) return;
  if (!aiPrompt.trim() && !aiPhoto) {
    aiError = 'Describe your set or add a photo first.';
    showPanel();
    return;
  }

  aiBusy = true;
  aiError = '';
  aiNote = '';
  showPanel();

  try {
    const res = await fetch('/api/ai/design', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: aiPrompt.trim(),
        image: aiPhoto ? { mimeType: aiPhoto.mimeType, data: aiPhoto.data } : null,
      }),
    });
    if (res.status === 401) {
      location.href = '/login';
      return;
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'Could not make a set. Try again.');

    // new set, not saved yet
    const made = body.design;
    design = { shape: made.shape, length: made.length, nails: made.nails };
    title = made.title;
    savedId = null;
    window.history.replaceState(null, '', '/studio');
    document.title = `${title} | Nail Studio`;
    picked = null;
    aiNote = body.note || `Made "${title}". Tweak anything you like, then Save.`;
    save();
  } catch (err) {
    aiError = err instanceof TypeError ? 'Could not reach the server.' : err.message;
  } finally {
    aiBusy = false;
    showPanel();
  }
}

panelEl.addEventListener('input', e => {
  if (e.target.id === 'ai-prompt') aiPrompt = e.target.value;
});

panelEl.addEventListener('change', e => {
  if (e.target.id === 'ai-file') addPhoto(e.target.files[0]);
});

// warn before leaving
window.addEventListener('beforeunload', e => {
  if (unsaved) e.preventDefault();
});

const actions = {
  tab(value) {
    tab = value;
    showPanel();
    panelEl.scrollTop = 0;
  },
  shape(value) {
    design.shape = value;
    save();
  },
  length(value) {
    design.length = Number(value);
    save();
  },
  color(value) {
    nail().color = value;
    save();
  },
  'color-all'() {
    const color = nail().color;
    design.nails.forEach(n => (n.color = color));
    save();
  },
  finish(value) {
    const n = nail();
    if (n.finish !== value) {
      n.finish = value;
      n.accent = null;
    }
    save();
  },
  accent(value) {
    nail().accent = value;
    save();
  },
  'finish-all'() {
    const { finish, accent } = nail();
    design.nails.forEach(n => {
      n.finish = finish;
      n.accent = accent;
    });
    save();
  },
  tip(value) {
    const n = nail();
    n.tip = value === 'none' ? null : { color: TIP_COLORS[0], shift: 0, ...n.tip, style: value };
    save();
  },
  'tip-color'(value) {
    const n = nail();
    n.tip = { style: 'classic', shift: 0, ...n.tip, color: value };
    save();
  },
  'tip-all'() {
    const tip = nail().tip;
    design.nails.forEach(n => (n.tip = tip ? { ...tip } : null));
    save();
  },
  'add-charm'(value) {
    const charm = findCharm(value);
    if (!charm) return;
    const list = nail().charms;
    list.push(newCharm(charm, list.length));
    picked = list.length - 1;
    save();
  },
  'charm-color'(value) {
    const item = pickedCharm();
    if (!item) return;
    item.color = value;
    save();
  },
  'charm-custom'() {
    charmPickerOpen = !charmPickerOpen;
    tab = 'charms';
    showPanel();
    showCharmBar();
    panelEl.scrollTop = 0;
  },
  'charm-copy'() {
    const item = pickedCharm();
    if (!item) return;
    const copy = { ...item, id: makeId(), x: Math.min(1, item.x + 0.08), y: Math.min(1, item.y + 0.06) };
    nail().charms.splice(picked + 1, 0, copy);
    picked += 1;
    save();
  },
  'charm-front'() {
    moveCharm(1);
  },
  'charm-back'() {
    moveCharm(-1);
  },
  'charm-delete'() {
    if (picked == null) return;
    nail().charms.splice(picked, 1);
    picked = null;
    save();
  },
  'copy-all'() {
    const source = nail();
    design.nails = design.nails.map((n, i) => (i === current ? n : copyNail(source, n.finger)));
    save();
  },
  'reset-nail'() {
    design.nails[current] = newNail(nail().finger);
    picked = null;
    save();
  },
  'reset-set'() {
    if (!confirm('Clear the whole set? You can undo this.')) return;
    design = newDesign();
    picked = null;
    save();
  },
  undo() {
    restore(history.undo());
  },
  redo() {
    restore(history.redo());
  },
  'save-set'() {
    saveSet();
  },
  'ai-idea'(value) {
    aiPrompt = value;
    aiError = '';
    showPanel();
  },
  'ai-remove-photo'() {
    aiPhoto = null;
    showPanel();
  },
  'ai-make'() {
    makeSet();
  },
  export() {
    exportImage({ ...design, title }).catch(err => alert(`Export failed: ${err.message}`));
  },
};

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  const run = actions[btn.dataset.action];
  if (run) run(btn.dataset.value);
});

boardEl.addEventListener('click', e => {
  const target = e.target.closest('[data-nail]');
  if (!target) return;
  current = Number(target.dataset.nail);
  picked = null;
  render();
});

// color + slider inputs
const setters = {
  length: v => (design.length = Number(v)),
  color: v => (nail().color = v),
  accent: v => (nail().accent = v),
  'tip-color': v => (nail().tip = { style: 'classic', shift: 0, ...nail().tip, color: v }),
  'tip-shift': v => nail().tip && (nail().tip.shift = Number(v)),
  'charm-color': v => pickedCharm() && (pickedCharm().color = v),
  'charm-size': v => pickedCharm() && (pickedCharm().size = Number(v)),
  'charm-turn': v => pickedCharm() && (pickedCharm().rotation = Number(v)),
};

function setValue(name, value) {
  const set = setters[name];
  if (set) set(value);
}

function readInput(el) {
  return el.type === 'range' ? el.value : cleanHex(el.value);
}

document.addEventListener('input', e => {
  const el = e.target.closest('[data-input]');
  if (!el || el.classList.contains('hex')) return;
  const value = readInput(el);
  if (value == null) return;
  setValue(el.dataset.input, value);
  showBoard();
  showStage();
});

document.addEventListener('change', e => {
  const el = e.target.closest('[data-input]');
  if (!el) return;
  const value = readInput(el);
  if (value == null) {
    el.value = el.defaultValue;
    return;
  }
  setValue(el.dataset.input, value);
  save();
});

// color picker drags
watchPickers(
  (name, hex) => {
    setValue(name, hex);
    showBoard();
    showStage();
  },
  (name, hex) => {
    setValue(name, hex);
    save();
  },
);

// dragging charms
let drag = null;

function toNail(e) {
  const svg = stageEl.querySelector('svg');
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
}

stageEl.addEventListener('pointerdown', e => {
  const handle = e.target.closest('[data-handle]');
  const hit = e.target.closest('[data-charm]');
  const height = nailHeight(design.length);
  const p = toNail(e);

  if (handle && pickedCharm()) {
    const item = pickedCharm();
    const cx = item.x * 100;
    const cy = item.y * height;
    drag = {
      mode: handle.dataset.handle,
      cx,
      cy,
      size: item.size,
      rotation: item.rotation,
      dist: Math.hypot(p.x - cx, p.y - cy) || 1,
      angle: Math.atan2(p.y - cy, p.x - cx),
      moved: false,
    };
  } else if (hit) {
    picked = Number(hit.dataset.charm);
    const item = pickedCharm();
    drag = { mode: 'move', dx: p.x - item.x * 100, dy: p.y - item.y * height, moved: false };
    showStage();
    showCharmBar();
    if (charmPickerOpen) showPanel();
  } else {
    if (picked != null) {
      picked = null;
      showStage();
      showCharmBar();
      if (charmPickerOpen) showPanel();
    }
    return;
  }

  stageEl.setPointerCapture(e.pointerId);
  e.preventDefault();
});

stageEl.addEventListener('pointermove', e => {
  const item = pickedCharm();
  if (!drag || !item) return;
  const height = nailHeight(design.length);
  const p = toNail(e);

  if (drag.mode === 'move') {
    item.x = clamp((p.x - drag.dx) / 100, 0, 1);
    item.y = clamp((p.y - drag.dy) / height, 0, 1);
  } else if (drag.mode === 'size') {
    item.size = clamp((drag.size * Math.hypot(p.x - drag.cx, p.y - drag.cy)) / drag.dist, 0.05, 0.9);
  } else {
    const turn = ((Math.atan2(p.y - drag.cy, p.x - drag.cx) - drag.angle) * 180) / Math.PI;
    item.rotation = wrap(drag.rotation + turn);
  }

  drag.moved = true;
  showStage();
  syncSliders();
});

function endDrag() {
  if (drag && drag.moved) save();
  drag = null;
}

stageEl.addEventListener('pointerup', endDrag);
stageEl.addEventListener('pointercancel', endDrag);

// shortcuts
document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea')) return;
  const ctrl = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();

  if (ctrl && key === 's') {
    e.preventDefault();
    saveSet();
  } else if (ctrl && key === 'z') {
    e.preventDefault();
    e.shiftKey ? actions.redo() : actions.undo();
  } else if (ctrl && key === 'y') {
    e.preventDefault();
    actions.redo();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && pickedCharm()) {
    e.preventDefault();
    actions['charm-delete']();
  }
});

render();
if (savedId) loadSet().catch(() => showToast('Could not load that design.'));