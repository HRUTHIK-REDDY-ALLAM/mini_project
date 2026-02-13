const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Register Faculty
router.post('/register', async (req, res) => {
    const { name, email, password, department } = req.body;

    if (!email || !password || password.length < 6) {
        return res.status(400).json({ error: 'Invalid input' });
    }

    try {
        const userCheck = await pool.query('SELECT * FROM faculty WHERE email = $1', [email]);
        if (userCheck.rows.length > 0) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        await pool.query(
            'INSERT INTO faculty (name, email, password_hash, department) VALUES ($1, $2, $3, $4)',
            [name, email, passwordHash, department]
        );

        res.status(201).json({ message: 'Faculty registered successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Login Faculty
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const result = await pool.query('SELECT * FROM faculty WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const faculty = result.rows[0];
        const isMatch = await bcrypt.compare(password, faculty.password_hash);

        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: faculty.id, email: faculty.email, name: faculty.name },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRY }
        );

        res.json({ token, faculty: { id: faculty.id, name: faculty.name, email: faculty.email, department: faculty.department } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get Current Faculty (Protected)
router.get('/me', auth, async (req, res) => {
    try {
        const result = await pool.query('SELECT id, name, email, department FROM faculty WHERE id = $1', [req.faculty.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Faculty not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
