const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const voteController = require('../controllers/voteController');

const voteLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 10,
    message: { error: 'Too many votes submitted from this IP, please try again after a minute.' }
});

router.post('/:id/vote', voteLimiter, voteController.submitVote);
router.get('/:id/results', voteController.getResults);

module.exports = router;
