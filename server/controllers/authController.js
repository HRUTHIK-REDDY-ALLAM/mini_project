const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');

// Constant-time comparison so the invite code can't be guessed via response timing.
const codesMatch = (provided, expected) => {
    const a = crypto.createHash('sha256').update(String(provided)).digest();
    const b = crypto.createHash('sha256').update(String(expected)).digest();
    return crypto.timingSafeEqual(a, b);
};

const generateToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Invite-only: requires REGISTRATION_CODE to be set on the server and sent as `registrationCode`.
//          If REGISTRATION_CODE is not set, registration is disabled entirely.
const registerUser = async (req, res) => {
    const { username, email, password, registrationCode } = req.body || {};

    const expectedCode = process.env.REGISTRATION_CODE;
    if (!expectedCode) {
        return res.status(403).json({ message: 'Registration is disabled' });
    }
    if (!registrationCode || !codesMatch(registrationCode, expectedCode)) {
        return res.status(403).json({ message: 'Invalid registration code' });
    }

    if (!username || !email || !password) {
        return res.status(400).json({ message: 'Please add all fields' });
    }

    try {
        // Check if faculty exists
        const existing = await pool.query('SELECT id FROM faculty WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create faculty record
        const result = await pool.query(
            'INSERT INTO faculty (name, email, password_hash, department) VALUES ($1, $2, $3, $4) RETURNING id, name, email, department',
            [username, email, hashedPassword, 'General']
        );

        const faculty = result.rows[0];
        const token = generateToken({ id: faculty.id, name: faculty.name, email: faculty.email });

        res.status(201).json({
            token,
            faculty: {
                id: faculty.id,
                name: faculty.name,
                email: faculty.email
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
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

        const token = generateToken({ id: faculty.id, name: faculty.name, email: faculty.email });

        res.json({
            token,
            faculty: {
                id: faculty.id,
                name: faculty.name,
                email: faculty.email
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server Error' });
    }
};

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
    res.status(200).json(req.faculty);
};

module.exports = {
    registerUser,
    loginUser,
    getMe,
};

