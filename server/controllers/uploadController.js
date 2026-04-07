const multer = require('multer');
const path = require('path');
const { performOCR } = require('../services/ocrService');
const { makeCallWithRetry } = require('../services/callService');
const { Student, AttendanceLog } = require('../models');
const fs = require('fs');

// Configure Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = 'uploads/';
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir);
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, 'attendance-' + Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10000000 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png/;
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = filetypes.test(file.mimetype);
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb('Error: Images Only!');
        }
    }
}).single('image');

/**
 * STEP 1: Upload & OCR
 * Upload image → Run OCR → Return detected absent students
 * NO calls are made at this stage — teacher must verify first.
 */
const processAttendance = (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ message: err });
        }
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        try {
            console.log(`\n📋 Processing file: ${req.file.path}`);

            // 1. Perform OCR — returns only absent roll numbers
            const detectedRolls = await performOCR(req.file.path);
            console.log('Detected Absent Roll Numbers:', detectedRolls);

            // 2. Validate against Database — get full student details
            const absenteeList = [];
            const invalidRolls = [];

            for (const roll of detectedRolls) {
                const student = await Student.findOne({ where: { rollNumber: roll } });
                if (student) {
                    absenteeList.push({
                        rollNumber: student.rollNumber,
                        name: student.name,
                        parentName: student.parentName,
                        parentPhone: student.parentPhone,
                    });
                } else {
                    invalidRolls.push(roll);
                }
            }

            // 3. Return data for teacher verification (NO calls yet)
            res.json({
                message: 'OCR completed — Please verify the absent students list',
                step: 'verification',
                totalDetected: detectedRolls.length,
                verifiedAbsentees: absenteeList.length,
                invalidRolls: invalidRolls,
                absentees: absenteeList,
            });

        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error processing attendance: ' + error.message });
        }
    });
};

/**
 * STEP 2: Trigger a call for a SINGLE student
 * Called by the frontend one at a time for sequential call processing.
 */
const triggerCall = async (req, res) => {
    const { rollNumber } = req.body;

    if (!rollNumber) {
        return res.status(400).json({ message: 'Roll number is required' });
    }

    try {
        // Find student in DB
        const student = await Student.findOne({ where: { rollNumber } });
        if (!student) {
            return res.status(404).json({
                rollNumber,
                status: 'failed',
                message: 'Student not found in database'
            });
        }

        console.log(`\n📞 Triggering call for ${student.rollNumber} (${student.name}) → Parent: ${student.parentPhone}`);

        // Make the call via Twilio (using callService)
        const studentInfo = {
            name: student.name,
            rollNumber: student.rollNumber,
            date: new Date().toLocaleDateString('en-IN', {
                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
            })
        };
        const callResult = await makeCallWithRetry(
            student.parentPhone, 
            studentInfo, 
            student.parentLanguage || 'telugu',
            1
        );

        console.log(`📞 Call result for ${student.rollNumber}:`, callResult.success ? 'queued' : 'failed');

        res.json({
            rollNumber: student.rollNumber,
            name: student.name,
            parentName: student.parentName,
            parentPhone: student.parentPhone,
            callStatus: callResult.success ? 'queued' : 'failed',
            callSid: callResult.callSid || null,
            error: callResult.error || null,
        });

    } catch (error) {
        console.error('Call trigger error:', error);
        res.status(500).json({
            rollNumber,
            status: 'failed',
            message: 'Error triggering call: ' + error.message
        });
    }
};

/**
 * STEP 3: Save attendance log after all calls are done
 */
const saveLog = async (req, res) => {
    const { totalDetected, absenteesCount, callResults } = req.body;

    try {
        const log = await AttendanceLog.create({
            totalDetected: totalDetected || 0,
            absenteesCount: absenteesCount || 0,
            status: 'Completed'
        });

        console.log(`\n💾 Attendance log saved — ID: ${log.id}`);

        res.json({
            message: 'Attendance log saved',
            logId: log.id,
        });
    } catch (error) {
        console.error('Save log error:', error);
        res.status(500).json({ message: 'Error saving log' });
    }
};

module.exports = { processAttendance, triggerCall, saveLog };
