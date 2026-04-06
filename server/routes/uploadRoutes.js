const express = require('express');
const router = express.Router();
const { processAttendance } = require('../controllers/uploadController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, processAttendance);

module.exports = router;
