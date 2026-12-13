import { lighten, darken, mix, brightness, round } from './colors.js';
import { sparkle } from './finishes.js';

const GOLD = '#d4af37';
const SILVER = '#c3c7cf';
const ROSE = '#dca592';
const METALS = [GOLD, SILVER, ROSE];
const LIGHT = [-0.55, -0.83];

function points(list) {
  return list.map(p => `${round(p[0])},${round(p[1])}`).join(' ');
}

function circlePoints(count, radius, offset = -90) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = ((offset + (i * 360) / count) * Math.PI) / 180;
    out.push([radius * Math.cos(a), radius * Math.sin(a)]);
  }
  return out;
}

function halfway(a, b) {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

// facet lighting
function shade(color, tri, center, bias) {
  const mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 - center[0];
  const my = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 - center[1];
  const len = Math.hypot(mx, my) || 1;
  const v = ((mx / len) * LIGHT[0] + (my / len) * LIGHT[1]) * 0.8 + bias;
  if (v >= 0) return mix(color, '#ffffff', Math.min(0.85, 0.1 + v * 0.6));
  return mix(color, '#000000', Math.min(0.7, -v * 0.5));
}

function shadow(id, rx, ry, dx = 3, dy = 6) {
  return `<radialGradient id="${id}-shadow">
    <stop offset="0" stop-color="#000" stop-opacity="0.35"/>
    <stop offset="0.65" stop-color="#000" stop-opacity="0.12"/>
    <stop offset="1" stop-color="#000" stop-opacity="0"/>
  </radialGradient>
  <ellipse cx="${dx}" cy="${dy}" rx="${rx}" ry="${ry}" fill="url(#${id}-shadow)"/>`;
}

function metal(id, color, angle = 0) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${angle} 0.5 0.5)">
    <stop offset="0" stop-color="${lighten(color, 0.6)}"/>
    <stop offset="0.28" stop-color="${color}"/>
    <stop offset="0.5" stop-color="${darken(color, 0.38)}"/>
    <stop offset="0.7" stop-color="${lighten(color, 0.4)}"/>
    <stop offset="1" stop-color="${darken(color, 0.3)}"/>
  </linearGradient>`;
}

// gems
function gem(id, color, outer, inner, center, size) {
  const clear = brightness(color) > 0.82;
  const fire = ['#ffd3ec', '#cfe6ff', '#fff1bd', '#d9ffe9'];
  const n = inner.length;
  let facets = '';

  for (let i = 0; i < n; i++) {
    const a = inner[i];
    const b = inner[(i + 1) % n];
    const o0 = outer[2 * i];
    const o1 = outer[2 * i + 1];
    const o2 = outer[(2 * i + 2) % outer.length];
    const tris = [[a, o0, o1, -0.05], [a, o1, b, 0.18], [b, o1, o2, -0.15]];

    tris.forEach(([p, q, r, bias], k) => {
      let fill = shade(color, [p, q, r], center, bias);
      if (clear && (i + k) % 3 === 0) fill = mix(fill, fire[(i + k) % 4], 0.45);
      facets += `<polygon points="${points([p, q, r])}" fill="${fill}" stroke="${fill}" stroke-width="0.4"/>`;
    });
  }

  return shadow(id, size * 1.08, size * 1.08) +
    `<linearGradient id="${id}-table" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${lighten(color, 0.7)}"/>
      <stop offset="0.55" stop-color="${lighten(color, 0.25)}"/>
      <stop offset="1" stop-color="${color}"/>
    </linearGradient>` +
    facets +
    `<polygon points="${points(inner)}" fill="url(#${id}-table)"/>` +
    `<polygon points="${points(outer)}" fill="none" stroke="${darken(color, 0.45)}" stroke-opacity="0.6" stroke-width="1.6" stroke-linejoin="round"/>` +
    sparkle(center[0] - size * 0.28, center[1] - size * 0.3, size * 0.2, 0.95);
}

function roundGem(id, color) {
  return gem(id, color, circlePoints(16, 46), circlePoints(8, 24), [0, 0], 46);
}

function pearGem(id, color) {
  const outer = [];
  for (let j = 0; j < 16; j++) {
    const t = (j * Math.PI * 2) / 16;
    outer.push([50 * Math.sin(t) * Math.sin(t / 2), -44 * Math.cos(t) + 2]);
  }
  const center = [0, 10];
  const inner = [];
  for (let i = 0; i < 8; i++) inner.push(halfway(center, outer[2 * i]));
  return gem(id, color, outer, inner, center, 44);
}

function heartGem(id, color) {
  const outer = [];
  for (let j = 0; j < 16; j++) {
    const t = (j * Math.PI * 2) / 16;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    outer.push([x * 2.75, y * 2.75 - 7]);
  }
  const center = [0, -2];
  const inner = [];
  for (let i = 0; i < 8; i++) inner.push(halfway(center, outer[2 * i]));
  return gem(id, color, outer, inner, center, 44);
}

function pearl(id, color) {
  return shadow(id, 50, 50) +
    `<radialGradient id="${id}-body" cx="0.36" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.25" stop-color="${lighten(color, 0.5)}"/>
      <stop offset="0.7" stop-color="${color}"/>
      <stop offset="1" stop-color="${darken(color, 0.28)}"/>
    </radialGradient>
    <radialGradient id="${id}-glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.6" stop-color="#cfe0ff" stop-opacity="0"/>
      <stop offset="0.85" stop-color="#f3c6dc" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#c8e4ff" stop-opacity="0.3"/>
    </radialGradient>
    <circle r="46" fill="url(#${id}-body)"/>
    <circle r="46" fill="url(#${id}-glow)"/>
    <ellipse cx="-15" cy="-17" rx="12" ry="7" transform="rotate(-35 -15 -17)" fill="#fff" opacity="0.85"/>
    <circle r="46" fill="none" stroke="${darken(color, 0.35)}" stroke-opacity="0.35" stroke-width="1.2"/>`;
}

// metal charms
const HEART = 'M 0 40 C -10 30 -46 8 -46 -14 C -46 -32 -32 -42 -20 -42 C -10 -42 -3 -36 0 -28 C 3 -36 10 -42 20 -42 C 32 -42 46 -32 46 -14 C 46 8 10 30 0 40 Z';

function heartCharm(id, color) {
  return shadow(id, 50, 46) + metal(`${id}-a`, color, 0) + metal(`${id}-b`, color, 180) +
    `<path d="${HEART}" fill="url(#${id}-a)" stroke="${darken(color, 0.45)}" stroke-width="1.5"/>
    <path d="${HEART}" transform="translate(0 -1) scale(0.74)" fill="url(#${id}-b)"/>
    <path d="${HEART}" transform="translate(0 -2) scale(0.6)" fill="url(#${id}-a)" opacity="0.9"/>
    <ellipse cx="-22" cy="-24" rx="9" ry="5" transform="rotate(-40 -22 -24)" fill="#fff" opacity="0.75"/>`;
}

function starCharm(id, color) {
  const tips = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const r = i % 2 ? 20 : 48;
    tips.push([r * Math.cos(a), r * Math.sin(a) + 3]);
  }
  const center = [0, 3];
  let facets = '';
  for (let i = 0; i < 10; i++) {
    const tri = [center, tips[i], tips[(i + 1) % 10]];
    const fill = shade(color, tri, center, i % 2 ? 0.15 : -0.15);
    facets += `<polygon points="${points(tri)}" fill="${fill}" stroke="${fill}" stroke-width="0.4"/>`;
  }
  return shadow(id, 50, 48) + facets +
    `<polygon points="${points(tips)}" fill="none" stroke="${darken(color, 0.4)}" stroke-width="1.4" stroke-linejoin="round"/>`;
}

const LOOP = 'M -3 -2 C -16 -28 -50 -30 -48 -6 C -46 14 -18 16 -3 5 Z';
const HOLE = 'M -10 -2 C -20 -17 -38 -18 -37 -6 C -36 5 -22 7 -10 1 Z';
const TAIL = 'M -5 6 C -10 18 -16 30 -24 44 L -13 40 L -7 47 C -3 32 -1 20 1 8 Z';

function bowCharm(id, color) {
  const edge = darken(color, 0.4);
  const side = flip => `<g${flip ? ' transform="scale(-1 1)"' : ''}>
    <path d="${TAIL}" fill="url(#${id}-b)" stroke="${edge}" stroke-width="1"/>
    <path d="${LOOP}" fill="url(#${id}-a)" stroke="${edge}" stroke-width="1.2"/>
    <path d="${HOLE}" fill="${darken(color, 0.45)}" opacity="0.55"/>
    <ellipse cx="-30" cy="-16" rx="7" ry="3.5" transform="rotate(-25 -30 -16)" fill="#fff" opacity="0.6"/>
  </g>`;

  return shadow(id, 52, 44) + metal(`${id}-a`, color, 0) + metal(`${id}-b`, color, 90) +
    side(false) + side(true) +
    `<rect x="-9" y="-11" width="18" height="22" rx="7" fill="url(#${id}-b)" stroke="${edge}" stroke-width="1.2"/>
    <ellipse cx="-2" cy="-5" rx="3" ry="4" fill="#fff" opacity="0.55"/>`;
}

function seashell(id, color) {
  const baseY = 36;
  const radius = 60;
  const ribs = 8;
  const spread = 56;
  const angle = j => ((-spread + (j * spread * 2) / ribs) * Math.PI) / 180;
  const at = (a, r) => [r * Math.sin(a), baseY - r * Math.cos(a)];

  const edge = [];
  for (let j = 0; j <= ribs; j++) edge.push(at(angle(j), radius));

  let d = `M 0 ${baseY} L ${round(edge[0][0])} ${round(edge[0][1])}`;
  for (let j = 0; j < ribs; j++) {
    const [cx, cy] = at(angle(j + 0.5), radius + 9);
    d += ` Q ${round(cx)} ${round(cy)} ${round(edge[j + 1][0])} ${round(edge[j + 1][1])}`;
  }
  d += ' Z';

  let lines = '';
  for (let j = 1; j < ribs; j++) {
    const [x, y] = at(angle(j), radius * 0.97);
    lines += `<line x1="0" y1="${baseY}" x2="${round(x)}" y2="${round(y)}" stroke="${darken(color, 0.35)}" stroke-opacity="0.55" stroke-width="1.6"/>`;
  }
  for (let j = 0; j < ribs; j++) {
    const [x, y] = at(angle(j + 0.5), radius * 0.92);
    lines += `<line x1="0" y1="${baseY - 4}" x2="${round(x)}" y2="${round(y)}" stroke="${lighten(color, 0.5)}" stroke-opacity="0.5" stroke-width="1.2"/>`;
  }

  const ear = 'M -4 34 L -18 29 L -16 42 L -3 42 Z';
  const edgeColor = darken(color, 0.4);

  return shadow(id, 54, 44, 3, 4) + metal(`${id}-a`, color, 90) +
    `<path d="${ear}" fill="url(#${id}-a)" stroke="${edgeColor}" stroke-width="1"/>
    <path d="${ear}" transform="scale(-1 1)" fill="url(#${id}-a)" stroke="${edgeColor}" stroke-width="1"/>
    <path d="${d}" fill="url(#${id}-a)" stroke="${edgeColor}" stroke-width="1.2" stroke-linejoin="round"/>` +
    lines;
}

function starfish(id, color) {
  const tips = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const r = i % 2 ? 20 : 43;
    tips.push([r * Math.cos(a), r * Math.sin(a) + 3]);
  }

  let dots = '';
  for (let i = 0; i < 10; i += 2) {
    for (const t of [0.3, 0.5, 0.68, 0.84]) {
      const x = round(tips[i][0] * t);
      const y = round((tips[i][1] - 3) * t + 3);
      dots += `<circle cx="${x}" cy="${y}" r="${round(3.4 - 2 * t)}" fill="${lighten(color, 0.55)}" opacity="0.85"/>`;
    }
  }

  return shadow(id, 50, 48) + metal(`${id}-a`, color, 20) +
    `<polygon points="${points(tips)}" fill="url(#${id}-a)" stroke="url(#${id}-a)" stroke-width="9" stroke-linejoin="round"/>` +
    dots +
    `<circle cx="0" cy="3" r="4" fill="${lighten(color, 0.5)}"/>`;
}

export const CHARMS = [
  { id: 'rhinestone', name: 'Rhinestone', group: 'Gems', color: '#eef3fb', colors: ['#eef3fb', '#f7a8c8', '#9fd3ff', '#1f8a5b', '#b5121b', '#7b4bb7'], size: 0.16, draw: roundGem },
  { id: 'pear_gem', name: 'Pear gem', group: 'Gems', color: '#1f8a5b', colors: ['#1f8a5b', '#eef3fb', '#e75b8f', '#3f6fd8', '#7b4bb7', '#b5121b'], size: 0.24, draw: pearGem },
  { id: 'heart_gem', name: 'Heart gem', group: 'Gems', color: '#e75b8f', colors: ['#e75b8f', '#eef3fb', '#b5121b', '#9fd3ff', '#7b4bb7', '#1f8a5b'], size: 0.24, draw: heartGem },
  { id: 'pearl', name: 'Pearl', group: 'Pearls', color: '#f6efe4', colors: ['#f6efe4', '#f5d9e0', '#e6e3ec', '#2d2a33'], size: 0.14, draw: pearl },
  { id: 'heart_charm', name: 'Heart', group: 'Charms', color: GOLD, colors: METALS, size: 0.26, draw: heartCharm },
  { id: 'star_charm', name: 'Star', group: 'Charms', color: SILVER, colors: METALS, size: 0.26, draw: starCharm },
  { id: 'bow', name: 'Bow', group: 'Charms', color: GOLD, colors: METALS, size: 0.34, draw: bowCharm },
  { id: 'seashell', name: 'Seashell', group: 'Tropical', color: GOLD, colors: [...METALS, '#f3d9c8'], size: 0.3, draw: seashell },
  { id: 'starfish', name: 'Starfish', group: 'Tropical', color: '#f08a6c', colors: [...METALS, '#f08a6c'], size: 0.3, draw: starfish },
];

export const CHARM_GROUPS = ['Gems', 'Pearls', 'Charms', 'Tropical'];

export function findCharm(id) {
  return CHARMS.find(c => c.id === id);
}