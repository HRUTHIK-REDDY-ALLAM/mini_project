const multer = require('multer');
const path = require('path');
const { performOCR } = require('../services/ocrService');
const { makeCall } = require('../services/voiceService');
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
    limits: { fileSize: 5000000 }, // 5MB limit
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

const processAttendance = (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ message: err });
        }
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        try {
            console.log(`Processing file: ${req.file.path}`);

            // 1. Perform OCR
            const detectedRolls = await performOCR(req.file.path);
            console.log('Detected Roll Numbers:', detectedRolls);

            // 2. Validate against Database
            const absenteeList = [];
            const invalidRolls = [];

            for (const roll of detectedRolls) {
                const student = await Student.findByPk(roll);
                if (student) {
                    absenteeList.push(student);
                } else {
                    invalidRolls.push(roll);
                }
            }

            // 3. Trigger Calls
            const callResults = [];
            for (const student of absenteeList) {
                const callStatus = await makeCall(student, {
                    name: student.parentName,
                    phone: student.parentPhone
                });
                callResults.push({
                    rollNumber: student.rollNumber,
                    status: callStatus.status
                });
            }

            // 4. Save Log
            await AttendanceLog.create({
                totalDetected: detectedRolls.length,
                absenteesCount: absenteeList.length,
                status: 'Success'
            });

            // 5. Return Report
            res.json({
                message: 'Attendance processed successfully',
                totalDetected: detectedRolls.length,
                verifiedAbsentees: absenteeList.length,
                invalidRolls: invalidRolls,
                absentees: absenteeList.map(s => ({
                    rollNumber: s.rollNumber,
                    name: s.name,
                    class: s.class
                })),
                callStatus: callResults
            });

        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error processing attendance' });
        }
    });
};

module.exports = { processAttendance };
