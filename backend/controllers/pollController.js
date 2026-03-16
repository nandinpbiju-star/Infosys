const db = require('../config/db');

const pollsRef = db.collection('polls');

// POST /api/polls – Create a new poll
exports.createPoll = async (req, res) => {
    try {
        const { question, options } = req.body;

        if (!question || !question.trim()) {
            return res.status(400).json({ error: 'Poll question is required' });
        }

        if (!options || !Array.isArray(options) || options.length < 2) {
            return res.status(400).json({ error: 'At least 2 options are required' });
        }

        const validOptions = options
            .map(opt => (typeof opt === 'string' ? opt.trim() : ''))
            .filter(opt => opt.length > 0);

        if (validOptions.length < 2) {
            return res.status(400).json({ error: 'At least 2 non-empty options are required' });
        }

        const pollData = {
            question: question.trim(),
            options: validOptions.map(text => ({ text, votes: 0 })),
            createdAt: new Date().toISOString(),
            isOpen: true
        };

        const docRef = await pollsRef.add(pollData);
        res.status(201).json({ _id: docRef.id, ...pollData });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET /api/polls – Get all polls
exports.getAllPolls = async (req, res) => {
    try {
        const snapshot = await pollsRef.orderBy('createdAt', 'desc').get();
        const polls = snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() }));
        res.json(polls);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET /api/polls/:id – Get poll by ID
exports.getPollById = async (req, res) => {
    try {
        const doc = await pollsRef.doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Poll not found' });
        }
        res.json({ _id: doc.id, ...doc.data() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// DELETE /api/polls/:id – Delete a poll
exports.deletePoll = async (req, res) => {
    try {
        const docRef = pollsRef.doc(req.params.id);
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
