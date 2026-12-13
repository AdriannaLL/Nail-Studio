import { SHAPES, TIPS, LENGTHS } from '../public/js/shapes.js';
import { FINISHES } from '../public/js/finishes.js';
import { CHARMS } from '../public/js/charms.js';
import { FINGERS, makeId } from '../public/js/design.js';
import { cleanHex } from '../public/js/colors.js';
import { cleanDesign } from './cleanDesign.js';

// where charms can go
const SPOTS = {
    center: [0.5, 0.5],
    top: [0.5, 0.28],
    bottom: [0.5, 0.72],
    left: [0.34, 0.5],
    right: [0.66, 0.5],
};

const HEX = { type: 'string', description: 'Hex color like #e8b4b8' };

// what gemini has to send back
export const AI_SCHEMA = {
    type: 'object',
    properties: {
        title: { type: 'string', description: 'Short name for the set, 2-5 words' },
        note: { type: 'string', description: 'One friendly sentence about the set' },
        shape: { type: 'string', enum: SHAPES.map(s => s.id) },
        length: { type: 'string', enum: LENGTHS.map(l => l.id) },
        nails: {
            type: 'array',
            description: 'Exactly 5 nails in order: thumb, index, middle, ring, pinky',
            minItems: 5,
            maxItems: 5,
            items: {
                type: 'object',
                properties: {
                    color: HEX,
                    finish: { type: 'string', enum: FINISHES.map(f => f.id) },
                    accent: { type: ['string', 'null'], description: 'Hex color for glitter, ombre fade or cat-eye shine, otherwise null' },
                    tip: { type: 'string', enum: ['none', ...TIPS.map(t => t.id)] },
                    tipColor: HEX,
                    charms: {
                        type: 'array',
                        maxItems: 4,
                        items: {
                            type: 'object',
                            properties: {
                                type: { type: 'string', enum: CHARMS.map(c => c.id) },
                                color: HEX,
                                spot: { type: 'string', enum: Object.keys(SPOTS) },
                            },
                            required: ['type', 'color', 'spot'],
                        },
                    },
                },
                required: ['color', 'finish', 'accent', 'tip', 'tipColor', 'charms'],
            },
        },
    },
    required: ['title', 'note', 'shape', 'length', 'nails'],
};

const list = items => items.map(i => `${i.id} (${i.label || i.name})`).join(', ');

export const AI_RULES = `You design press-on nail sets for a nail design app.
Turn the user's description or inspiration photo into one set of 5 nails.
Only use these options:
- Shapes: ${list(SHAPES)}
- Lengths: ${list(LENGTHS)}
- Finishes: ${list(FINISHES)}. Glitter, ombre and cat_eye use an accent color.
- French tips: none, ${list(TIPS)}
- Charms: ${list(CHARMS)}. Charm spots: ${Object.keys(SPOTS).join(', ')}.
Rules:
- Colors are 6-digit hex codes.
- Keep charms tasteful: usually 0-3 per nail, often only on accent nails.
- If something asked for is not available, pick the closest option and mention it in the note.
- If the request has nothing to do with nails, still make a simple pretty set and say so in the note.`;

function pick(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
}

// turns gemini's answer into a studio design
export function fromAi(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.nails)) return { error: 'The AI sent back an empty design.' };

    const tipIds = TIPS.map(t => t.id);
    const nails = FINGERS.map((finger, i) => {
        const n = raw.nails[i] || raw.nails[raw.nails.length - 1] || {};
        const tip = pick(n.tip, tipIds, null);
        const charms = (Array.isArray(n.charms) ? n.charms : []).slice(0, 4).map(c => {
            const info = CHARMS.find(item => item.id === c.type);
            if (!info) return null;
            const [x, y] = SPOTS[c.spot] || SPOTS.center;
            return { id: makeId(), type: info.id, x, y, size: info.size, rotation: 0, color: cleanHex(c.color, info.color) };
        }).filter(Boolean);

        return {
            finger,
            color: cleanHex(n.color, '#e8b4b8'),
            finish: pick(n.finish, FINISHES.map(f => f.id), 'glossy'),
            accent: cleanHex(n.accent, null),
            tip: tip ? { style: tip, color: cleanHex(n.tipColor, '#fbf8f4'), shift: 0 } : null,
            charms,
        };
    });

    const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 60) : 'AI set';
    const { design, error } = cleanDesign({
        title,
        shape: pick(raw.shape, SHAPES.map(s => s.id), 'almond'),
        length: pick(raw.length, LENGTHS.map(l => l.id), 'medium'),
        nails,
    });
    if (error) return { error: 'The AI sent back a design that did not fit the studio. Try again.' };

    const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 300) : '';
    return { design, note };
}