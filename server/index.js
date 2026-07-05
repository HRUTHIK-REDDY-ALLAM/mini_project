const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

// Load .env only in local development (Vercel injects env vars automatically)
if (!process.env.VERCEL) {
    require('dotenv').config({ path: path.join(__dirname, '../.env') });
    require('dotenv').config({ path: path.join(__dirname, '.env') });
}

const { pool } = require('./db');
const authRoutes = require('./routes/authRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, '../public'))); // Serve frontend
app.use('/uploads', express.static('uploads'));

// Test DB connection on startup
pool.query('SELECT NOW()')
    .then(() => console.log('PostgreSQL connected'))
    .catch(err => console.error('DB connection failed:', err.message));

// Health check endpoint for debugging
app.get('/api/health', async (req, res) => {
    try {
        const dbResult = await pool.query('SELECT NOW() as time');
        res.json({ status: 'ok', db: 'connected', time: dbResult.rows[0].time, env: { DATABASE_URL: !!process.env.DATABASE_URL, JWT_SECRET: !!process.env.JWT_SECRET, NODE_ENV: process.env.NODE_ENV } });
    } catch (err) {
        res.status(500).json({ status: 'error', error: err.message, stack: err.stack });
    }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);

// Fallback for SPA (optional, serve index.html for unknown routes)
// app.get('*', (req, res) => {
//     res.sendFile(path.join(__dirname, '../public/index.html'));
// });

// Start Server (only if run directly)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

// Export for Vercel
module.exports = app;

