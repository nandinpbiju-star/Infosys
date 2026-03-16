const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const pollRoutes = require('./routes/pollRoutes');
const voteRoutes = require('./routes/voteRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Initialize the database (loads JSON files)
require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// API Routes
app.use('/api/polls', pollRoutes);
app.use('/api/polls', voteRoutes);
app.use('/api/admin', adminRoutes);

// Serve frontend pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.get('/create', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'create.html'));
});

app.get('/vote', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'vote.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'admin.html'));
});

// Start server conditionally for Vercel
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
}

module.exports = app;
