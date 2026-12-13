import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import designRoutes from './routes/designs.js';
import aiRoutes from './routes/ai.js';
import { requireLogin, requirePage } from './middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(
    import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const { MONGODB_URI, SESSION_SECRET } = process.env;
const WEEK = 7 * 24 * 60 * 60;

if (!MONGODB_URI || !SESSION_SECRET) {
    console.error('Missing MONGODB_URI or SESSION_SECRET. Add them to your .env file.');
    process.exit(1);
}
if (!process.env.GEMINI_API_KEY) {
    console.warn('No GEMINI_API_KEY in .env. The AI box will not work.');
}

// render runs behind a proxy
app.set('trust proxy', 1);

app.use(session({
    name: 'nailstudio.sid',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: MONGODB_URI, ttl: WEEK }),
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: WEEK * 1000,
    },
}));

// photos need a bigger limit
app.use('/api/ai', express.json({ limit: '3mb' }), requireLogin, aiRoutes);
app.use(express.json({ limit: '100kb' }));

app.use('/api/auth', authRoutes);
app.use('/api/designs', requireLogin, designRoutes);

// quick check
app.get('/api/health', (req, res) => {
    res.json({ ok: true, database: mongoose.connection.readyState === 1 });
});

// pages
const page = name => path.join(__dirname, 'public', name);
const loggedIn = req => Boolean(req.session.userId);

app.get('/', (req, res) => (loggedIn(req) ? res.redirect('/studio') : res.sendFile(page('index.html'))));
app.get(['/studio', '/studio.html'], requirePage, (req, res) => res.sendFile(page('studio.html')));
app.get(['/designs', '/designs.html'], requirePage, (req, res) => res.sendFile(page('designs.html')));
app.get(['/login', '/login.html'], (req, res) => (loggedIn(req) ? res.redirect('/studio') : res.sendFile(page('login.html'))));
app.get(['/signup', '/signup.html'], (req, res) => (loggedIn(req) ? res.redirect('/studio') : res.sendFile(page('signup.html'))));

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// errors
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid JSON.' });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ error: 'That is too big to send.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Try again.' });
});

async function start() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');
    } catch (err) {
        console.error('Could not connect to MongoDB:', err.message);
        process.exit(1);
    }

    app.listen(PORT, err => {
        if (err) {
            console.error(`Could not start server: ${err.message}`);
            process.exit(1);
        }
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

start();