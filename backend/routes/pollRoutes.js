const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const pollController = require('../controllers/pollController');

const createPollLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 5,
    message: { error: 'Too many polls created from this IP, please try again after a minute.' }
});

router.post('/', createPollLimiter, pollController.createPoll);
router.get('/', pollController.getAllPolls);
router.get('/:id', pollController.getPollById);
router.delete('/:id', pollController.deletePoll);

module.exports = router;
