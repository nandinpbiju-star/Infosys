const jwt = require('jsonwebtoken');
const supabase = require('../config/db');

// In a real app, this should be an environment variable.
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_admin_key_2026';
const ADMIN_USER = { username: 'Nandin', password: 'leoisgod' };

// POST /api/admin/login
exports.login = (req, res) => {
    const { username, password } = req.body;

    if (username === ADMIN_USER.username && password === ADMIN_USER.password) {
        const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
        return res.json({ token, message: 'Login successful' });
    }

    res.status(401).json({ error: 'Invalid credentials' });
};

// Middleware: Verify Admin Token
exports.verifyAdmin = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.role === 'admin') {
            req.admin = true;
            next();
        } else {
            res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
        }
    } catch (err) {
        res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
    }
};

// PATCH /api/admin/polls/:id/status
exports.togglePollStatus = async (req, res) => {
    try {
        const { data: poll, error: fetchErr } = await supabase
            .from('polls')
            .select('id, is_open')
            .eq('id', req.params.id)
            .single();

        if (fetchErr || !poll) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        const newStatus = poll.is_open === undefined ? false : !poll.is_open;

        const { error: updateErr } = await supabase
            .from('polls')
            .update({ is_open: newStatus })
            .eq('id', req.params.id);

        if (updateErr) throw updateErr;

        res.json({ message: `Poll is now ${newStatus ? 'Open' : 'Closed'}`, isOpen: newStatus });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// DELETE /api/admin/polls/:id
exports.deletePoll = async (req, res) => {
    try {
        const { data: poll, error: fetchErr } = await supabase
            .from('polls')
            .select('id')
            .eq('id', req.params.id)
            .single();

        if (fetchErr || !poll) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        // Delete the poll (CASCADE handles options + votes)
        const { error: delErr } = await supabase
            .from('polls')
            .delete()
            .eq('id', req.params.id);

        if (delErr) throw delErr;

        res.json({ message: 'Poll deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
