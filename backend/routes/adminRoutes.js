const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const adminController = require('../controllers/adminController');

const loginLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 5,
    message: { error: 'Too many login attempts, please try again after a minute.' }
});

// Public
router.post('/login', loginLimiter, adminController.login);

// Protected
router.patch('/polls/:id/status', adminController.verifyAdmin, adminController.togglePollStatus);
router.delete('/polls/:id', adminController.verifyAdmin, adminController.deletePoll);

module.exports = router;
