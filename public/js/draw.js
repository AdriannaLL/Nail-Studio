import { nailPath, nailHeight, tipPath } from './shapes.js';
import { finishLayers } from './finishes.js';
import { findCharm } from './charms.js';
import { cleanHex, darken, lighten, round } from './colors.js';
import { FINGERS } from './design.js';

export const FINGER_SIZE = { thumb: 1.18, index: 0.96, middle: 1.02, ring: 0.95, pinky: 0.78 };

function clamp(value, min, max, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function drawTip(tip, length, id) {
  const color = cleanHex(tip.color, '#fbf8f4');
  const d = tipPath(tip.style, length, tip.shift);  
  // soft edge under the tip
  return `<linearGradient id="${id}-tip" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${lighten(color, 0.3)}"/>
      <stop offset="1" stop-color="${color}"/>
    </linearGradient>
    <path d="${d}" fill="${darken(color, 0.4)}" opacity="0.18" transform="translate(0 1.8)"/>
    <path d="${d}" fill="url(#${id}-tip)"/>`;
}

function drawShine(id, h) {
  return `<path d="M 15 ${round(h * 0.1)} C 9 ${round(h * 0.35)} 10 ${round(h * 0.62)} 17 ${round(h * 0.84)} L 27 ${round(h * 0.8)} C 21 ${round(h * 0.6)} 20 ${round(h * 0.36)} 27 ${round(h * 0.1)} Z" fill="url(#${id}-shine)" opacity="0.7"/>
    <ellipse cx="70" cy="${round(Math.max(h * 0.2, 18))}" rx="5" ry="${round(Math.min(h * 0.06, 9))}" fill="#fff" opacity="0.28"/>`;
}

function drawCharm(item, index, height, id, editing) {
  const charm = findCharm(item.type);
  if (!charm) return '';

  const x = clamp(item.x, 0, 1, 0.5) * 100;
  const y = clamp(item.y, 0, 1, 0.5) * height;
  const size = clamp(item.size, 0.05, 0.9, charm.size);
  const rotation = clamp(item.rotation, -180, 180, 0);
  const color = cleanHex(item.color, charm.color);
  const tag = editing ? ` data-charm="${index}"` : '';
  const hit = editing ? '<circle r="50" fill="transparent"/>' : '';

  return `<g${tag} transform="translate(${round(x)} ${round(y)}) rotate(${round(rotation)}) scale(${round(size, 3)})">${charm.draw(id, color)}${hit}</g>`;
}

export function drawNail(nail, shape, length, id, seed, editing = false) {
  const height = nailHeight(length);
  const outline = nailPath(shape, length);
  const color = cleanHex(nail.color, '#e8b4b8');
  const finish = finishLayers(nail.finish, color, nail.accent, height, id, seed);
  const charms = (nail.charms || []).map((c, i) => drawCharm(c, i, height, `${id}-c${i}`, editing)).join('');

  return `<g>
    <clipPath id="${id}-clip"><path d="${outline}"/></clipPath>
    <linearGradient id="${id}-curve" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.28"/>
      <stop offset="0.22" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.8" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="${id}-shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0.05"/>
      <stop offset="0.4" stop-color="#fff" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    ${finish.defs}
    <path d="${outline}" fill="#3a2a2a" opacity="0.14" transform="translate(1.5 3)"/>
    <g clip-path="url(#${id}-clip)">
      <rect x="-5" y="-5" width="110" height="${height + 10}" fill="${finish.fill}"/>
      ${finish.overlay}
      ${nail.tip ? drawTip(nail.tip, length, id) : ''}
      <rect x="-5" y="-5" width="110" height="${height + 10}" fill="url(#${id}-curve)"/>
      ${finish.gloss ? drawShine(id, height) : ''}
      ${charms}
    </g>
    <path d="${outline}" fill="none" stroke="${darken(color, 0.45)}" stroke-opacity="0.3" stroke-width="1"/>
  </g>`;
}

// all five nails
export function drawBoard(design, options = {}) {
  const { id = 'board', selected = -1, clickable = false, padding = 14, background = null, scale = 0 } = options;
  const height = nailHeight(design.length);
  const gap = 22;
  const tallest = height * Math.max(...Object.values(FINGER_SIZE));
  let x = padding;
  let body = '';

  FINGERS.forEach((finger, i) => {
    const size = FINGER_SIZE[finger];
    const top = padding + tallest - height * size;
    const attrs = clickable ? ` data-nail="${i}" class="board-nail"` : '';
    const hitbox = clickable ? `<rect x="-6" y="-6" width="112" height="${height + 12}" fill="transparent"/>` : '';

    body += `<g transform="translate(${round(x)} ${round(top)}) scale(${size})"${attrs}>
      ${hitbox}
      ${drawNail(design.nails[i], design.shape, design.length, `${id}-n${i}`, i + 1)}
    </g>`;

    if (i === selected) {
      body += `<circle cx="${round(x + 50 * size)}" cy="${round(padding + tallest + 12)}" r="4" fill="#2a2322"/>`;
    }
    x += 100 * size + gap;
  });

  const width = round(x - gap + padding);
  const total = round(padding + tallest + (clickable ? 22 : 0) + padding);
  const sizeAttrs = scale ? ` width="${round(width * scale)}" height="${round(total * scale)}"` : '';
  const bg = background ? `<rect width="${width}" height="${total}" fill="${background}"/>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${total}"${sizeAttrs}>${bg}${body}</svg>`;
}

function drawSelection(item, height) {
  const cx = item.x * 100;
  const cy = item.y * height;
  const half = 50 * item.size;
  const rad = (item.rotation * Math.PI) / 180;
  const turn = (x, y) => [
    round(cx + x * Math.cos(rad) - y * Math.sin(rad)),
    round(cy + x * Math.sin(rad) + y * Math.cos(rad)),
  ];
  const [sx, sy] = turn(half, half);
  const [tx, ty] = turn(0, -half);
  const [rx, ry] = turn(0, -half - 14);

  const handle = (name, x, y, fill) => `<g data-handle="${name}">
    <circle cx="${x}" cy="${y}" r="11" fill="transparent"/>
    <circle cx="${x}" cy="${y}" r="4.6" fill="${fill}" stroke="#2a2322" stroke-width="1.3"/>
  </g>`;

  return `<g pointer-events="none">
      <rect x="${round(-half)}" y="${round(-half)}" width="${round(half * 2)}" height="${round(half * 2)}"
        transform="translate(${round(cx)} ${round(cy)}) rotate(${round(item.rotation)})"
        fill="none" stroke="#2a2322" stroke-width="0.8" stroke-dasharray="3 2"/>
      <line x1="${tx}" y1="${ty}" x2="${rx}" y2="${ry}" stroke="#2a2322" stroke-width="0.8"/>
    </g>` +
    handle('size', sx, sy, '#ffffff') +
    handle('turn', rx, ry, '#a8646f');
}

// big editing view
export function drawStage(design, index, selected = null) {
  const nail = design.nails[index];
  const height = nailHeight(design.length);
  const pad = 26;
  const box = selected != null && nail.charms[selected] ? drawSelection(nail.charms[selected], height) : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${100 + pad * 2} ${height + pad * 2}">
    ${drawNail(nail, design.shape, design.length, 'stage', index + 1, true)}
    ${box}
  </svg>`;
}

export function drawMiniNail(nail, shape, id) {
  const height = nailHeight('short');
  return `<svg viewBox="-6 -6 112 ${height + 12}" aria-hidden="true">${drawNail(nail, shape, 'short', id, 3)}</svg>`;
}

export function drawCharmIcon(charm, color, id) {
  return `<svg viewBox="-56 -56 112 112" aria-hidden="true">${charm.draw(id, color)}</svg>`;
}