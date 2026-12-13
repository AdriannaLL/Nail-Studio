const BED = 100;

export const MIN_LENGTH = 2;
export const MAX_LENGTH = 140;

export const SHAPES = [
  { id: 'almond', label: 'Almond' },
  { id: 'oval', label: 'Oval' },
  { id: 'round', label: 'Round' },
  { id: 'squoval', label: 'Squoval' },
  { id: 'square', label: 'Square' },
  { id: 'coffin', label: 'Coffin' },
  { id: 'stiletto', label: 'Stiletto' },
];

export const LENGTHS = [
  { id: 'extra_short', label: 'XS', edge: 6 },
  { id: 'short', label: 'S', edge: 22 },
  { id: 'medium', label: 'M', edge: 45 },
  { id: 'long', label: 'L', edge: 75 },
  { id: 'extra_long', label: 'XL', edge: 110 },
];

export const TIPS = [
  { id: 'classic', label: 'Classic' },
  { id: 'thin', label: 'Thin classic' },
  { id: 'almond', label: 'Almond' },
  { id: 'deep', label: 'Thick almond' },
  { id: 'thin_almond', label: 'Thin almond' },
  { id: 'straight', label: 'Straight' },
  { id: 'v', label: 'V-tip' },
  { id: 'y2k', label: 'Y2K' },
];

const r = n => Math.round(n * 10) / 10;

// length can be a number or a preset name
export function freeEdge(length) {
  const n = Number(length);
  if (length !== null && length !== '' && Number.isFinite(n)) {
    return Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, n));
  }
  const found = LENGTHS.find(l => l.id === length);
  return found ? found.edge : 45;
}

export function nailHeight(length) {
  return BED + freeEdge(length);
}

// rounded tip from the left side up to the center, mirrored on the right
function curveTop(t, x1, y1, x2, y2, peak = 0) {
  return `C ${r(x1)} ${r(y1)} ${r(x2)} ${r(y2)} 50 ${r(peak)} C ${r(100 - x2)} ${r(y2)} ${r(100 - x1)} ${r(y1)} 100 ${r(t)}`;
}

// flat tip with rounded corners
function flatTop(corner) {
  const k = corner * 0.45;
  return `C 0 ${r(k)} ${r(k)} 0 ${r(corner)} 0 L ${r(100 - corner)} 0 C ${r(100 - k)} 0 100 ${r(k)} 100 ${r(corner)}`;
}

// nail is 100 wide, tip at the top, cuticle at the bottom
export function nailPath(shape, length) {
  const edge = freeEdge(length);
  const h = BED + edge;
  const base = h - 30;
  const fit = (want, min) => Math.min(Math.max(want, min), base - 10);
  let t;
  let top;

  switch (shape) {
    case 'square':
      t = 6;
      top = flatTop(t);
      break;
    case 'squoval':
      t = 20;
      top = flatTop(t);
      break;
    case 'round':
      t = fit(Math.min(edge, 30) + 20, 26);
      top = curveTop(t, 0, t * 0.5, 18, 0);
      break;
    case 'oval':
      t = fit(edge * 0.6 + 34, 36);
      top = curveTop(t, 0, t * 0.45, 20, 0);
      break;
    case 'coffin': {
      t = fit(edge + 40, 42);
      const x = Math.min(21, t * 0.3);
      top = `L ${r(x - 1.2)} 5 Q ${r(x)} 0 ${r(x + 6)} 0 L ${r(94 - x)} 0 Q ${r(100 - x)} 0 ${r(101.2 - x)} 5 L 100 ${r(t)}`;
      break;
    }
    case 'stiletto':
      t = fit(edge + 66, 58);
      top = curveTop(t, 0, t * 0.5, 45, t * 0.1);
      break;
    default:
      t = fit(edge + 52, 46);
      top = curveTop(t, 0, t * 0.5, 27, 0);
  }

  return `M 0 ${r(base)} L 0 ${r(t)} ${top} L 100 ${r(base)} C 100 ${r(h - 12)} 80 ${r(h)} 50 ${r(h)} C 20 ${r(h)} 0 ${r(h - 12)} 0 ${r(base)} Z`;
}

export const MIN_SHIFT = -40;
export const MAX_SHIFT = 60;

// french tip, center depth and side depth
export function tipPath(style, length, shift = 0) {
  const edge = freeEdge(length);
  const e = Math.max(edge, 12);
  const max = BED + edge - 34;
  let center;
  let side;
  let kind = 'arc';

  switch (style) {
    case 'thin':
    case 'micro':
      center = Math.max(e * 0.35, 6);
      side = center + 10;
      break;
    case 'almond':
      center = e * 0.8;
      side = e + 34;
      kind = 'u';
      break;
    case 'deep':
      center = e + 10;
      side = e + 56;
      kind = 'u';
      break;
    case 'thin_almond':
      center = Math.max(e * 0.4, 7);
      side = center + 30;
      kind = 'u';
      break;
    case 'straight':
      center = e + 2;
      side = center;
      kind = 'line';
      break;
    case 'v':
      center = e;
      side = e + 26;
      kind = 'line';
      break;
    case 'y2k':
      center = e * 0.6;
      side = e + 44;
      kind = 'swoop';
      break;
    default:
      center = e + 4;
      side = e + 22;
  }

  // move the whole tip up or down
  const spread = side - center;
  const move = Math.min(MAX_SHIFT, Math.max(MIN_SHIFT, Number(shift) || 0));
  center = Math.min(Math.max(center + move, 3), max);
  side = Math.min(center + spread, max);
  const d = side - center;

  let line;
  if (kind === 'line') {
    line = `L 50 ${r(center)} L 100 ${r(side)}`;
  } else {
    const [x1, y1, x2, y2] = {
      arc: [16.7, center + d / 3, 33.3, center],
      u: [3, center + d * 0.3, 22, center],
      swoop: [24, side - d * 0.1, 46, center + d * 0.3],
    }[kind];
    line = curveTop(side, x1, y1, x2, y2, center);
  }

  return `M -5 ${r(side)} L 0 ${r(side)} ${line} L 105 ${r(side)} L 105 -5 L -5 -5 Z`;
}