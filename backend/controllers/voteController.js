const supabase = require('../config/db');

// POST /api/polls/:id/vote – Submit a vote
exports.submitVote = async (req, res) => {
    try {
        const { id } = req.params;
        const { optionIndex, voterId } = req.body;
        const voterIP = req.ip || req.headers['x-forwarded-for'] || 'unknown';

        // Fallback if no voterId provided (older clients)
        const finalVoterId = voterId || voterIP;

        // Validate poll exists
        const { data: poll, error: pollErr } = await supabase
            .from('polls')
            .select('*, poll_options(*)')
            .eq('id', id)
            .single();

        if (pollErr || !poll) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        if (poll.is_open === false) {
            return res.status(403).json({ error: 'This poll has been closed by an admin' });
        }

        const sortedOptions = (poll.poll_options || []).sort(
            (a, b) => a.option_index - b.option_index
        );

        // Validate option index
        if (optionIndex === undefined || optionIndex < 0 || optionIndex >= sortedOptions.length) {
            return res.status(400).json({ error: 'Invalid option selected' });
        }

        // Check for duplicate vote (by IP or fingerprint)
        const voteByIpId = `${id}_${voterIP.replace(/[/.]/g, '_')}`;
        const voteByFingerprintId = `${id}_${finalVoterId.replace(/[/.]/g, '_')}`;

        const { data: existingVotes } = await supabase
            .from('votes')
            .select('id')
            .in('id', [voteByIpId, voteByFingerprintId]);

        if (existingVotes && existingVotes.length > 0) {
            return res.status(403).json({ error: 'You have already voted on this poll' });
        }

        // Record the vote
        const { error: voteErr } = await supabase.from('votes').insert({
            id: voteByFingerprintId,
            poll_id: id,
            option_index: optionIndex,
            voter_ip: voterIP,
            voter_id: finalVoterId,
        });

        if (voteErr) throw voteErr;

        // Increment vote count on the poll option
        const targetOption = sortedOptions[optionIndex];
        const { error: updateErr } = await supabase
            .from('poll_options')
            .update({ votes: targetOption.votes + 1 })
            .eq('id', targetOption.id);

        if (updateErr) throw updateErr;

        // Return updated poll data
        targetOption.votes += 1;

        res.json({
            message: 'Vote submitted successfully',
            poll: {
                _id: id,
                question: poll.question,
                options: sortedOptions.map(o => ({ text: o.text, votes: o.votes })),
                createdAt: poll.created_at,
                isOpen: poll.is_open,
            },
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET /api/polls/:id/results – Get poll results
exports.getResults = async (req, res) => {
    try {
        const { data: poll, error } = await supabase
            .from('polls')
            .select('*, poll_options(*)')
            .eq('id', req.params.id)
            .single();

        if (error || !poll) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        const sortedOptions = (poll.poll_options || []).sort(
            (a, b) => a.option_index - b.option_index
        );

        const totalVotes = sortedOptions.reduce((sum, opt) => sum + opt.votes, 0);

        const results = {
            _id: poll.id,
            question: poll.question,
            totalVotes,
            options: sortedOptions.map(opt => ({
                text: opt.text,
                votes: opt.votes,
                percentage: totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0,
            })),
            createdAt: poll.created_at,
        };

        res.json(results);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
