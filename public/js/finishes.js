import { lighten, darken, mix, cleanHex, random, round } from './colors.js';

export const FINISHES = [
  { id: 'glossy', label: 'Glossy' },
  { id: 'matte', label: 'Matte' },
  {
    id: 'glitter',
    label: 'Glitter',
    accentLabel: 'Glitter color',
    accent: '#f3e7c9',
    accents: ['#f3e7c9', '#ffffff', '#d4af37', '#c3c7cf', '#f4a6bd', '#8cc4ec'],
  },
  {
    id: 'ombre',
    label: 'Ombré',
    accentLabel: 'Fade color',
    accent: '#fbf6f1',
    accents: ['#fbf6f1', '#f4a6bd', '#1f1d22', '#c3a3e6', '#8cc4ec', '#d4af37'],
  },
  { id: 'chrome', label: 'Chrome' },
  {
    id: 'cat_eye',
    label: 'Cat-eye',
    accentLabel: 'Shine color',
    accent: '#d6defc',
    accents: ['#d6defc', '#f3e7c9', '#f7c6d9', '#b8f0d8', '#e0c8ff', '#ffffff'],
  },
];

export const FINISH_BY_ID = Object.fromEntries(FINISHES.map(f => [f.id, f]));

export function sparkle(x, y, r, opacity = 1) {
  [x, y, r] = [round(x), round(y), round(r)];
  return `<path d="M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z" fill="#fff" opacity="${opacity}"/>`;
}

function depth(id, color) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${lighten(color, 0.12)}"/>
    <stop offset="0.55" stop-color="${color}"/>
    <stop offset="1" stop-color="${darken(color, 0.12)}"/>
  </linearGradient>`;
}

function flakes(id, colors, seed, count, size, min, max) {
  const rand = random(seed * 97 + 13);
  let out = `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">`;
  for (let i = 0; i < count; i++) {
    const x = round(rand() * size);
    const y = round(rand() * size);
    const w = round(min + rand() * (max - min));
    const color = colors[Math.floor(rand() * colors.length)];
    const opacity = round(0.55 + rand() * 0.45);
    const turn = Math.floor(rand() * 90);
    out += `<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="${color}" opacity="${opacity}" transform="rotate(${turn} ${x} ${y})"/>`;
  }
  return out + '</pattern>';
}

function sparkles(height, seed, count = 6) {
  const rand = random(seed * 31 + 7);
  let out = '';
  for (let i = 0; i < count; i++) {
    out += sparkle(10 + rand() * 80, 8 + rand() * (height - 20), 2 + rand() * 2.5, 0.9);
  }
  return out;
}

export function finishLayers(finishId, base, accent, height, id, seed) {
  const finish = FINISH_BY_ID[finishId] || FINISH_BY_ID.glossy;
  const extra = cleanHex(accent, finish.accent || '#ffffff');
  const cover = fill => `<rect x="-5" y="-5" width="110" height="${height + 10}" fill="${fill}"/>`;

  switch (finish.id) {
    case 'matte':
      return {
        defs: `<filter id="${id}-grain" filterUnits="userSpaceOnUse" x="-5" y="-5" width="110" height="${height + 10}">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="${seed}"/>
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.5 0 0 0 -0.12"/>
        </filter>`,
        fill: mix(base, '#8a8a8a', 0.06),
        overlay: `<rect x="-5" y="-5" width="110" height="${height + 10}" filter="url(#${id}-grain)"/>`,
        gloss: false,
      };

    case 'glitter': {
      const colors = [extra, lighten(extra, 0.55), '#ffffff', darken(extra, 0.25), mix(extra, base, 0.4)];
      return {
        defs: depth(`${id}-depth`, base) + flakes(`${id}-flakes`, colors, seed, 120, 40, 0.5, 1.8),
        fill: `url(#${id}-depth)`,
        overlay: cover(`url(#${id}-flakes)`) + sparkles(height, seed),
        gloss: true,
      };
    }

    case 'ombre':
      return {
        defs: `<linearGradient id="${id}-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${extra}"/>
          <stop offset="0.12" stop-color="${extra}"/>
          <stop offset="0.7" stop-color="${base}"/>
          <stop offset="1" stop-color="${darken(base, 0.06)}"/>
        </linearGradient>`,
        fill: `url(#${id}-fade)`,
        overlay: '',
        gloss: true,
      };

    case 'chrome':
      return {
        defs: `<linearGradient id="${id}-chrome" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="${darken(base, 0.55)}"/>
          <stop offset="0.18" stop-color="${lighten(base, 0.55)}"/>
          <stop offset="0.32" stop-color="${base}"/>
          <stop offset="0.5" stop-color="${lighten(base, 0.75)}"/>
          <stop offset="0.62" stop-color="${darken(base, 0.25)}"/>
          <stop offset="0.82" stop-color="${lighten(base, 0.35)}"/>
          <stop offset="1" stop-color="${darken(base, 0.5)}"/>
        </linearGradient>
        <linearGradient id="${id}-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity="0.45"/>
          <stop offset="0.35" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>`,
        fill: `url(#${id}-chrome)`,
        overlay: cover(`url(#${id}-sheen)`),
        gloss: true,
      };

    case 'cat_eye': {
      const dark = darken(base, 0.3);
      return {
        defs: depth(`${id}-depth`, dark) +
          flakes(`${id}-shimmer`, [extra, lighten(extra, 0.5)], seed, 140, 30, 0.25, 0.7) +
          `<linearGradient id="${id}-band" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(-62 0.5 0.5)">
            <stop offset="0" stop-color="${extra}" stop-opacity="0"/>
            <stop offset="0.28" stop-color="${extra}" stop-opacity="0"/>
            <stop offset="0.44" stop-color="${extra}" stop-opacity="0.45"/>
            <stop offset="0.5" stop-color="${lighten(extra, 0.5)}" stop-opacity="0.85"/>
            <stop offset="0.56" stop-color="${extra}" stop-opacity="0.45"/>
            <stop offset="0.72" stop-color="${extra}" stop-opacity="0"/>
            <stop offset="1" stop-color="${extra}" stop-opacity="0"/>
          </linearGradient>`,
        fill: `url(#${id}-depth)`,
        overlay: `<g opacity="0.3">${cover(`url(#${id}-shimmer)`)}</g>` + cover(`url(#${id}-band)`),
        gloss: true,
      };
    }

    default:
      return {
        defs: depth(`${id}-depth`, base),
        fill: `url(#${id}-depth)`,
        overlay: '',
        gloss: true,
      };
  }
}