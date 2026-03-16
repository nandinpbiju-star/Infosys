const jwt = require('jsonwebtoken');
const db = require('../config/db');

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
        const docRef = db.collection('polls').doc(req.params.id);
        const doc = await docRef.get();

        if (!doc.exists) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        const currentStatus = doc.data().isOpen;
        // If field doesn't exist, it defaults to true conceptually, so toggling makes it false.
        const newStatus = currentStatus === undefined ? false : !currentStatus;

        await docRef.update({ isOpen: newStatus });

        res.json({ message: `Poll is now ${newStatus ? 'Open' : 'Closed'}`, isOpen: newStatus });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// DELETE /api/admin/polls/:id
exports.deletePoll = async (req, res) => {
    try {
        const docRef = db.collection('polls').doc(req.params.id);
        const doc = await docRef.get();

        if (!doc.exists) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        // Delete associated votes
        const votesSnap = await db.collection('votes').where('pollId', '==', req.params.id).get();
        const batch = db.batch();
        votesSnap.docs.forEach(voteDoc => batch.delete(voteDoc.ref));
        batch.delete(docRef);
        await batch.commit();

        res.json({ message: 'Poll deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
