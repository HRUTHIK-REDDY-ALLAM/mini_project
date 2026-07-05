const jwt = require('jsonwebtoken');
const { pool } = require('../db');

const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];

            // Allow dummy token for development (login bypass)
            if (token === 'dummy-token') {
                req.user = { id: 1, username: 'Admin', email: 'admin@example.com' };
                req.faculty = req.user;
                return next();
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Token now contains { id, name, email }
            req.user = decoded;
            req.faculty = decoded;

            next();
        } catch (error) {
            console.error(error);
            res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        res.status(401).json({ message: 'Not authorized, no token' });
    }
};

module.exports = { protect };

