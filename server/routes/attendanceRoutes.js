const express = require('express');
const multer = require('multer');
const { pool } = require('../db');
const { extractRollNumbers, OcrServiceError } = require('../services/ocrService');
const { makeCallWithRetry } = require('../services/callService');
const auth = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Configure Multer (Memory Storage for Vercel/Serverless)
const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png|webp/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('Only images are allowed'));
    }
});

// Run multer and turn its rejections (wrong file type, too large) into 400s instead of 500s
const uploadImage = (req, res, next) => {
    upload.single('image')(req, res, (err) => {
        if (!err) return next();
        const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 10MB)' : err.message;
        return res.status(400).json({ error: message });
    });
};

// Upload image & OCR
router.post('/upload', auth, uploadImage, async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    try {
        // Pass buffer to OCR service (supports both buffer and path now)
        const { rollNumbers, rawText, studentsFromImage, totalStudents, absentCount } = await extractRollNumbers(req.file.buffer);

        // Find extracted roll numbers in DB
        const matchedStudents = [];
        const unmatchedRollNumbers = [];

        if (rollNumbers.length > 0) {
            // Create placeholders for IN clause: $1, $2, ...
            const placeholders = rollNumbers.map((_, i) => `$${i + 1}`).join(',');
            const query = `SELECT * FROM students WHERE roll_number IN (${placeholders})`;
            const result = await pool.query(query, rollNumbers);

            const foundRolls = new Set(result.rows.map(s => s.roll_number));

            matchedStudents.push(...result.rows);

            rollNumbers.forEach(roll => {
                if (!foundRolls.has(roll)) {
                    unmatchedRollNumbers.push(roll);
                }
            });
        }

        res.json({
            rawText,
            extractedRollNumbers: rollNumbers,
            matchedStudents,
            unmatchedRollNumbers,
            studentsFromImage: studentsFromImage || [],
            totalStudents: totalStudents || 0,
            absentCount: absentCount || 0
        });

    } catch (err) {
        console.error(err);
        if (err instanceof OcrServiceError) {
            return res.status(err.status).json({ error: err.message });
        }
        res.status(500).json({ error: 'OCR processing failed' });
    }
});

// Trigger Calls
router.post('/call', auth, async (req, res) => {
    const { rollNumbers, subject, date, period } = req.body;
    const facultyId = req.faculty.id;

    if (!rollNumbers || !Array.isArray(rollNumbers) || rollNumbers.length === 0) {
        return res.status(400).json({ error: 'No roll numbers provided' });
    }

    try {
        // Get student details
        const placeholders = rollNumbers.map((_, i) => `$${i + 1}`).join(',');
        const query = `SELECT * FROM students WHERE roll_number IN (${placeholders})`;
        const result = await pool.query(query, rollNumbers);
        const studentsToCall = result.rows;

        if (studentsToCall.length === 0) {
            return res.status(400).json({ error: 'No valid students found for calls' });
        }

        // Insert attendance records & Initial call logs
        const callPromises = studentsToCall.map(async (student) => {
            // Attendance
            const attRes = await pool.query(
                `INSERT INTO attendance (student_id, roll_number, date, subject, period, marked_by)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
                [student.id, student.roll_number, date || new Date(), subject, period, facultyId]
            );
            const attendanceId = attRes.rows[0].id;

            // Call Log (Pending)
            await pool.query(
                `INSERT INTO call_logs (attendance_id, parent_phone, language, call_status)
             VALUES ($1, $2, $3, 'pending')`,
                [attendanceId, student.parent_phone, student.parent_language]
            );

            return { student, attendanceId };
        });

        const tasks = await Promise.all(callPromises);

        res.json({ message: `Initiated calls for ${tasks.length} students` });

        // Background Processing
        (async () => {
            for (const task of tasks) {
                const { student, attendanceId } = task;
                try {
                    // Update to in_progress
                    await pool.query(`UPDATE call_logs SET call_status = 'in_progress' WHERE attendance_id = $1`, [attendanceId]);

                    const studentInfo = {
                        name: student.name,
                        rollNumber: student.roll_number,
                        class: student.class,
                        section: student.section,
                        date: date || new Date().toLocaleDateString(),
                        subject: subject || 'N/A' // Subject is now optional
                    };

                    const callResult = await makeCallWithRetry(student.parent_phone, studentInfo, student.parent_language);

                    // Update final status
                    const finalStatus = callResult.success ? 'completed' : 'failed';
                    const failureReason = callResult.error || null;
                    const callSid = callResult.callSid || null;

                    await pool.query(
                        `UPDATE call_logs SET 
                        call_status = $1, 
                        attempt_number = $2, 
                        twilio_call_sid = $3, 
                        failure_reason = $4,
                        called_at = NOW()
                     WHERE attendance_id = $5`,
                        [finalStatus, callResult.attempts, callSid, failureReason, attendanceId]
                    );

                } catch (bgErr) {
                    console.error(`Background call error for ${student.roll_number}:`, bgErr);
                }
            }
        })();

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to process calls' });
    }
});

// Status Route
router.get('/status', auth, async (req, res) => {
    const date = req.query.date || new Date().toISOString().split('T')[0];

    try {
        const query = `
            SELECT 
                a.id, a.roll_number, a.date, a.subject, 
                s.name as student_name, s.parent_phone, 
                c.call_status, c.attempt_number, c.failure_reason, c.called_at
            FROM attendance a
            JOIN students s ON a.student_id = s.id
            LEFT JOIN call_logs c ON a.id = c.attendance_id
            WHERE a.date = $1
            ORDER BY a.created_at DESC
        `;
        const result = await pool.query(query, [date]);

        const summary = {
            total: result.rows.length,
            completed: result.rows.filter(r => r.call_status === 'completed').length,
            failed: result.rows.filter(r => r.call_status === 'failed').length,
            pending: result.rows.filter(r => r.call_status === 'pending' || r.call_status === 'in_progress').length
        };

        res.json({ date, summary, records: result.rows });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch status' });
    }
});

// Students List
router.get('/students', auth, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM students WHERE is_active = true ORDER BY roll_number');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch students' });
    }
});

module.exports = router;
