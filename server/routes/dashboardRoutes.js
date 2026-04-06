const express = require('express');
const router = express.Router();

router.get('/stats', (req, res) => {
    res.json({ message: 'Dashboard stats' });
});

module.exports = router;
