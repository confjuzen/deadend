const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const db = require('./db');

// Import routes
const authRoutes = require('./routes/auth');
const adsRoutes = require('./routes/ads');
const companiesRoutes = require('./routes/companies');
const usersRoutes = require('./routes/users');
const applicationsRoutes = require('./routes/applications');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint (before static files)
app.get('/api/health', async (req, res) => {
    try {
        await new Promise((resolve, reject) => {
            db.get('SELECT 1', (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
        res.json({ status: 'OK', message: 'Database connected successfully' });
    } catch (error) {
        console.error('Health check error:', error);
        res.status(500).json({ status: 'ERROR', message: 'Database connection failed' });
    }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/ads', adsRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/applications', applicationsRoutes);

// Serve static files from web directory
app.use(express.static(path.join(__dirname, '..', 'web')));

// Serve uploaded files (CVs) statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Catch-all handler for API routes that don't exist
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler for everything else
app.use('*', (req, res) => {
    res.status(404).send('Page not found');
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 DeadEnd server running on port ${PORT}`);
    console.log(`📊 Health check available at http://localhost:${PORT}/api/health`);
    console.log(`🌐 Frontend available at http://localhost:${PORT}`);
});

module.exports = app;
