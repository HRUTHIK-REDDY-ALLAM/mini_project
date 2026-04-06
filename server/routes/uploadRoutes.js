const express = require('express');
const router = express.Router();
const { processAttendance, triggerCall, saveLog } = require('../controllers/uploadController');
const { protect } = require('../middleware/authMiddleware');

// Step 1: Upload image & run OCR (returns absent list for verification)
router.post('/', protect, processAttendance);

// Step 2: Trigger a single call (called one at a time by frontend)
router.post('/call', protect, triggerCall);

// Step 3: Save attendance log after calls are done
router.post('/log', protect, saveLog);

module.exports = router;
