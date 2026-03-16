const supabase = require('../config/db');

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

        // Insert the poll
        const { data: poll, error: pollError } = await supabase
            .from('polls')
            .insert({ question: question.trim() })
            .select()
            .single();

        if (pollError) throw pollError;

        // Insert the options
        const optionRows = validOptions.map((text, index) => ({
            poll_id: poll.id,
            text,
            votes: 0,
            option_index: index,
        }));

        const { data: insertedOptions, error: optError } = await supabase
            .from('poll_options')
            .insert(optionRows)
            .select();

        if (optError) throw optError;

        res.status(201).json({
            _id: poll.id,
            question: poll.question,
            options: insertedOptions
                .sort((a, b) => a.option_index - b.option_index)
                .map(o => ({ text: o.text, votes: o.votes })),
            createdAt: poll.created_at,
            isOpen: poll.is_open,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET /api/polls – Get all polls
exports.getAllPolls = async (req, res) => {
    try {
        const { data: polls, error } = await supabase
            .from('polls')
            .select('*, poll_options(*)')
            .order('created_at', { ascending: false });

        if (error) throw error;

        const result = polls.map(poll => ({
            _id: poll.id,
            question: poll.question,
            options: (poll.poll_options || [])
                .sort((a, b) => a.option_index - b.option_index)
                .map(o => ({ text: o.text, votes: o.votes })),
            createdAt: poll.created_at,
            isOpen: poll.is_open,
        }));

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET /api/polls/:id – Get poll by ID
exports.getPollById = async (req, res) => {
    try {
        const { data: poll, error } = await supabase
            .from('polls')
            .select('*, poll_options(*)')
            .eq('id', req.params.id)
            .single();

        if (error || !poll) {
            return res.status(404).json({ error: 'Poll not found' });
        }

        res.json({
            _id: poll.id,
            question: poll.question,
            options: (poll.poll_options || [])
                .sort((a, b) => a.option_index - b.option_index)
                .map(o => ({ text: o.text, votes: o.votes })),
            createdAt: poll.created_at,
            isOpen: poll.is_open,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// DELETE /api/polls/:id – Delete a poll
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

        // Delete the poll (CASCADE will remove options and votes)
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
