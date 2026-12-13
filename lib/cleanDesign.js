import { SHAPES, TIPS, LENGTHS, MIN_LENGTH, MAX_LENGTH, MIN_SHIFT, MAX_SHIFT } from '../public/js/shapes.js';
import { FINISHES } from '../public/js/finishes.js';
import { CHARMS } from '../public/js/charms.js';
import { FINGERS, makeId } from '../public/js/design.js';
import { cleanHex } from '../public/js/colors.js';

const SHAPE_IDS = SHAPES.map(s => s.id);
const TIP_IDS = TIPS.map(t => t.id);
const FINISH_IDS = FINISHES.map(f => f.id);
const CHARM_IDS = CHARMS.map(c => c.id);
const MAX_CHARMS = 30;

const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNumber = v => typeof v === 'number' && Number.isFinite(v);
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function cleanTitle(value) {
    if (typeof value !== 'string') return null;
    const title = value.trim().replace(/\s+/g, ' ');
    return title.length >= 1 && title.length <= 60 ? title : null;
}

function cleanLength(value) {
    if (isNumber(value)) return clamp(Math.round(value), MIN_LENGTH, MAX_LENGTH);
    const preset = LENGTHS.find(l => l.id === value);
    return preset ? preset.edge : null;
}

function cleanTip(tip) {
    if (tip === null || tip === undefined) return null;
    if (!isObject(tip) || !TIP_IDS.includes(tip.style)) return undefined;
    const color = cleanHex(tip.color);
    if (!color) return undefined;
    const shift = isNumber(tip.shift) ? clamp(Math.round(tip.shift), MIN_SHIFT, MAX_SHIFT) : 0;
    return { style: tip.style, color, shift };
}

function cleanCharm(charm) {
    if (!isObject(charm) || !CHARM_IDS.includes(charm.type)) return null;
    const color = cleanHex(charm.color);
    if (!color || ![charm.x, charm.y, charm.size, charm.rotation].every(isNumber)) return null;
    return {
        id: typeof charm.id === 'string' && /^[a-z0-9]{1,20}$/i.test(charm.id) ? charm.id : makeId(),
        type: charm.type,
        x: clamp(charm.x, 0, 1),
        y: clamp(charm.y, 0, 1),
        size: clamp(charm.size, 0.05, 0.9),
        rotation: clamp(charm.rotation, -180, 180),
        color,
    };
}

function cleanNail(nail, finger) {
    if (!isObject(nail)) return null;
    const color = cleanHex(nail.color);
    if (!color || !FINISH_IDS.includes(nail.finish)) return null;

    const accent = nail.accent == null ? null : cleanHex(nail.accent);
    if (accent === null && nail.accent != null) return null;

    const tip = cleanTip(nail.tip);
    if (tip === undefined) return null;

    const list = nail.charms === undefined ? [] : nail.charms;
    if (!Array.isArray(list) || list.length > MAX_CHARMS) return null;
    const charms = list.map(cleanCharm);
    if (charms.includes(null)) return null;

    return { finger, color, finish: nail.finish, accent, tip, charms };
}

// checks a design before saving
export function cleanDesign(input) {
    if (!isObject(input)) return { error: 'Design is missing.' };

    const title = cleanTitle(input.title === undefined ? 'Untitled set' : input.title);
    if (!title) return { error: 'Name must be 1-60 characters.' };

    if (!SHAPE_IDS.includes(input.shape)) return { error: 'Unknown nail shape.' };

    const length = cleanLength(input.length);
    if (length === null) return { error: 'Invalid nail length.' };

    if (!Array.isArray(input.nails) || input.nails.length !== FINGERS.length) {
        return { error: 'A set needs exactly 5 nails.' };
    }
    const nails = input.nails.map((n, i) => cleanNail(n, FINGERS[i]));
    const bad = nails.indexOf(null);
    if (bad !== -1) return { error: `The ${FINGERS[bad]} nail has invalid data.` };

    return { design: { title, shape: input.shape, length, nails } };
}