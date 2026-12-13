import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import { AI_SCHEMA, AI_RULES, fromAi } from '../lib/aiDesign.js';

const router = Router();
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const MAX_PROMPT = 500;
const MAX_IMAGE = 2 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

// 8 tries per minute each
const LIMIT = 8;
const recent = new Map();

function tooMany(userId) {
    const now = Date.now();
    const times = (recent.get(userId) || []).filter(t => now - t < 60000);
    if (times.length >= LIMIT) return true;
    times.push(now);
    recent.set(userId, times);
    return false;
}

function readImage(image) {
    if (image === undefined || image === null) return null;
    if (typeof image !== 'object' || !IMAGE_TYPES.includes(image.mimeType) || typeof image.data !== 'string') {
        return { error: 'Photo must be a JPG, PNG or WebP.' };
    }
    if (!/^[A-Za-z0-9+/]+=*$/.test(image.data) || image.data.length * 0.75 > MAX_IMAGE) {
        return { error: 'That photo is too big or broken. Try another one.' };
    }
    return { part: { inlineData: { mimeType: image.mimeType, data: image.data } } };
}

router.post('/design', async(req, res) => {
    const body = req.body || {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const photo = readImage(body.image);

    if (photo && photo.error) return res.status(400).json({ error: photo.error });
    if (!prompt && !photo) return res.status(400).json({ error: 'Describe your set or add a photo.' });
    if (prompt.length > MAX_PROMPT) return res.status(400).json({ error: `Keep it under ${MAX_PROMPT} characters.` });
    if (!ai) return res.status(503).json({ error: 'AI is not set up yet. Add GEMINI_API_KEY to .env.' });
    if (tooMany(req.session.userId)) return res.status(429).json({ error: 'Slow down a little. Try again in a minute.' });

    const parts = [];
    if (photo) parts.push(photo.part);
    parts.push({ text: prompt || 'Make a set that matches the nails in this photo.' });

    let raw;
    try {
        const result = await ai.models.generateContent({
            model: MODEL,
            contents: [{ role: 'user', parts }],
            config: {
                systemInstruction: AI_RULES,
                responseMimeType: 'application/json',
                responseJsonSchema: AI_SCHEMA,
                temperature: 0.8,
            },
        });
        raw = JSON.parse(result.text);
    } catch (err) {
        console.error('Gemini error:', err.status || '', err.message);
        if (err.status === 429) return res.status(503).json({ error: 'The AI is busy right now. Try again in a minute.' });
        return res.status(502).json({ error: 'The AI could not make a set this time. Try again.' });
    }

    const { design, note, error } = fromAi(raw);
    if (error) return res.status(502).json({ error });
    res.json({ design, note });
});

export default router;