import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const router = Router();
const USERNAME = /^[a-z0-9_.-]{3,24}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROUNDS = 12;

function readForm(body) {
    const data = body || {};
    const username = typeof data.username === 'string' ? data.username.trim().toLowerCase() : '';
    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const password = typeof data.password === 'string' ? data.password : '';
    return { username, email, password };
}

function checkForm({ username, email, password }) {
    if (!USERNAME.test(username)) {
        return 'Username must be 3-24 characters: letters, numbers, dots, dashes or underscores.';
    }
    if (email.length > 254 || !EMAIL.test(email)) {
        return 'Enter a valid email.';
    }
    // bcrypt only reads 72 bytes
    if (password.length < 4 || Buffer.byteLength(password) > 72) {
        return 'Password must be 4-72 characters.';
    }
    return null;
}

// new session id on login
function startSession(req, user) {
    return new Promise((resolve, reject) => {
        req.session.regenerate(err => {
            if (err) return reject(err);
            req.session.userId = user._id.toString();
            req.session.save(saveErr => (saveErr ? reject(saveErr) : resolve()));
        });
    });
}

router.post('/signup', async(req, res) => {
    const form = readForm(req.body);
    const problem = checkForm(form);
    if (problem) return res.status(400).json({ error: problem });

    if (await User.exists({ username: form.username })) {
        return res.status(409).json({ error: 'That username is taken.' });
    }
    if (await User.exists({ email: form.email })) {
        return res.status(409).json({ error: 'That email is already used.' });
    }

    try {
        const passwordHash = await bcrypt.hash(form.password, ROUNDS);
        const user = await User.create({ username: form.username, email: form.email, passwordHash });
        await startSession(req, user);
        res.status(201).json({ user: user.toPublic() });
    } catch (err) {
        // same name at the same time
        if (err.code === 11000) {
            const field = err.keyPattern && err.keyPattern.email ? 'email is already used' : 'username is taken';
            return res.status(409).json({ error: `That ${field}.` });
        }
        throw err;
    }
});

router.post('/login', async(req, res) => {
    const { username, password } = readForm(req.body);
    const user = username && password ? await User.findOne({ username }) : null;
    const ok = user && (await bcrypt.compare(password, user.passwordHash));

    if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });

    await startSession(req, user);
    res.json({ user: user.toPublic() });
});

router.post('/logout', (req, res, next) => {
    req.session.destroy(err => {
        if (err) return next(err);
        res.clearCookie('nailstudio.sid');
        res.json({ ok: true });
    });
});

router.get('/me', async(req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in.' });

    const user = await User.findById(req.session.userId);
    if (!user) {
        req.session.destroy(() => {});
        return res.status(401).json({ error: 'Not logged in.' });
    }
    res.json({ user: user.toPublic() });
});

export default router;