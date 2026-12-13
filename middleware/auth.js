// for api routes
export function requireLogin(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Please log in first.' });
    }
    next();
}

// for pages
export function requirePage(req, res, next) {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    next();
}