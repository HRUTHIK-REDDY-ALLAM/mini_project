const jwt = require('jsonwebtoken');

// Verifies the Bearer JWT issued by /api/auth/login or /api/auth/register.
// There is intentionally no development bypass token: every request must carry a real, signed JWT.
const protect = (req, res, next) => {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ message: 'Not authorized, no token' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Token contains { id, name, email }
        req.user = decoded;
        req.faculty = decoded;
        return next();
    } catch (error) {
        return res.status(401).json({ message: 'Not authorized, token failed' });
    }
};

module.exports = { protect };
