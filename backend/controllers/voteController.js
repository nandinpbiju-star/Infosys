const db = require('../config/db');

const pollsRef = db.collection('polls');
const votesRef = db.collection('votes');

// POST /api/polls/:id/vote – Submit a vote
exports.submitVote = async (req, res) => {
    try {
        const { id } = req.params;
        const { optionIndex, voterId } = req.body;
        const voterIP = req.ip || req.headers['x-forwarded-for'] || 'unknown';

        // Fallback if no voterId provided (older clients)
        const finalVoterId = voterId || voterIP;

        // Validate poll exists
        const pollDoc = await pollsRef.doc(id).get();
        if (!pollDoc.exists) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        const pollData = pollDoc.data();

        if (pollData.isOpen === false) {
            return res.status(403).json({ error: 'This poll has been closed by an admin' });
        }

        // Validate option index
        if (optionIndex === undefined || optionIndex < 0 || optionIndex >= pollData.options.length) {
            return res.status(400).json({ error: 'Invalid option selected' });
        }

        // Check for duplicate vote (using composite document ID for IP, and querying for voterId)
        const voteByIpId = `${id}_${voterIP.replace(/[/.]/g, '_')}`;
        const voteByFingerprintId = `${id}_${finalVoterId.replace(/[/.]/g, '_')}`;

        const [ipVote, fpVote] = await Promise.all([
            votesRef.doc(voteByIpId).get(),
            votesRef.doc(voteByFingerprintId).get()
        ]);

        if (ipVote.exists || fpVote.exists) {
            return res.status(403).json({ error: 'You have already voted on this poll' });
        }

        // Record the vote (save by fingerprint ID usually, but also track IP)
        await votesRef.doc(voteByFingerprintId).set({
            pollId: id,
            optionIndex,
            voterIP,
            voterId: finalVoterId,
            votedAt: new Date().toISOString()
        });

        // Increment vote count on the poll option
        pollData.options[optionIndex].votes += 1;
        await pollsRef.doc(id).update({ options: pollData.options });

        res.json({ message: 'Vote submitted successfully', poll: { _id: id, ...pollData } });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET /api/polls/:id/results – Get poll results
exports.getResults = async (req, res) => {
    try {
        const doc = await pollsRef.doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        const pollData = doc.data();
        const totalVotes = pollData.options.reduce((sum, opt) => sum + opt.votes, 0);

        const results = {
            _id: doc.id,
            question: pollData.question,
            totalVotes,
            options: pollData.options.map(opt => ({
                text: opt.text,
                votes: opt.votes,
                percentage: totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0
            })),
            createdAt: pollData.createdAt
        };

        res.json(results);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
