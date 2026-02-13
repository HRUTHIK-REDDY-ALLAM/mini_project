const vision = require('@google-cloud/vision');
const path = require('path');
require('dotenv').config();

// Vercel deployment: Use credentials from env var if available
let clientConfig = {};

if (process.env.GOOGLE_CREDENTIALS_JSON) {
    try {
        const credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
        clientConfig = { credentials };
    } catch (err) {
        console.error('Failed to parse GOOGLE_CREDENTIALS_JSON', err);
    }
} else {
    // Local development: Use file path
    const keyFilename = process.env.GOOGLE_CLOUD_KEY_PATH
        ? path.resolve(process.cwd(), process.env.GOOGLE_CLOUD_KEY_PATH)
        : './google-credentials.json';
    clientConfig = { keyFilename };
}

const client = new vision.ImageAnnotatorClient(clientConfig);

/**
 * Extracts absent students from an attendance sheet image.
 * Uses document text detection with spatial layout awareness.
 * @param {string|Buffer} imageInput - Path to image file OR image buffer
 * @returns {Promise<{rollNumbers: string[], rawText: string, studentsFromImage: object[]}>}
 */
async function extractRollNumbers(imageInput) {
    try {
        console.log('Running Google Cloud Vision OCR...');

        // Prepare request based on input type
        const request = {
            image: {
                content: Buffer.isBuffer(imageInput) ? imageInput : undefined,
                source: !Buffer.isBuffer(imageInput) ? { filename: imageInput } : undefined
            }
        };

        // Use documentTextDetection for better layout/spatial awareness
        const [result] = await client.documentTextDetection(request);
        const fullTextAnnotation = result.fullTextAnnotation;

        if (!fullTextAnnotation) {
            console.log('No text detected in image.');
            return { rollNumbers: [], rawText: '', studentsFromImage: [], totalStudents: 0, absentCount: 0 };
        }

        const rawText = fullTextAnnotation.text;
        console.log('Raw OCR Text:\n', rawText);

        // Extract all words with their bounding box positions
        const words = [];
        for (const page of fullTextAnnotation.pages) {
            for (const block of page.blocks) {
                for (const paragraph of block.paragraphs) {
                    for (const word of paragraph.words) {
                        const text = word.symbols.map(s => s.text).join('');
                        const v = word.boundingBox.vertices;
                        const y = (v[0].y + v[1].y) / 2;
                        const x = (v[0].x + v[1].x) / 2;
                        words.push({ text, x: Math.round(x), y: Math.round(y) });
                    }
                }
            }
        }

        // Group words into rows by Y position
        // Use a wider threshold (25px) to capture attendance marks that are slightly offset
        words.sort((a, b) => a.y - b.y);
        const rows = [];
        let currentRow = [words[0]];

        for (let i = 1; i < words.length; i++) {
            if (Math.abs(words[i].y - currentRow[0].y) < 25) {
                currentRow.push(words[i]);
            } else {
                rows.push(currentRow);
                currentRow = [words[i]];
            }
        }
        if (currentRow.length > 0) rows.push(currentRow);

        // Sort words within each row by X position (left to right)
        rows.forEach(row => row.sort((a, b) => a.x - b.x));

        // First pass: identify student rows and orphan A-mark rows
        const rollPattern = /^\d{4,5}[A-Za-z]\d{4}$/i;
        const studentRows = []; // { row, roll, name, avgY, hasAbsent }
        const orphanARows = []; // { avgY } - rows with only A marks and no roll number

        for (const row of rows) {
            const rowTexts = row.map(w => w.text);
            const avgY = Math.round(row.reduce((s, w) => s + w.y, 0) / row.length);

            const rollWord = rowTexts.find(t => rollPattern.test(t));

            if (rollWord) {
                const roll = rollWord.toUpperCase();
                const rollIdx = rowTexts.indexOf(rollWord);

                // Extract name parts after roll number
                let nameParts = [];
                for (let i = rollIdx + 1; i < rowTexts.length; i++) {
                    const w = rowTexts[i];
                    if (/^[A-Za-z]{2,}/.test(w) && !/^A{1,4}$/i.test(w)) {
                        nameParts.push(w);
                    } else {
                        break;
                    }
                }
                const name = nameParts.length > 0 ? nameParts.join(' ') : null;

                // Check for A marks in the same row (after name)
                const afterNameIdx = rollIdx + 1 + nameParts.length;
                const attendanceTokens = rowTexts.slice(afterNameIdx);
                const hasAbsent = attendanceTokens.some(t => /^A{1,4}$/i.test(t));

                studentRows.push({ roll, name, avgY, hasAbsent });
                console.log(`  ${roll} | ${name || 'N/A'} | Marks: [${attendanceTokens.join(', ')}] | Absent: ${hasAbsent}`);
            } else {
                // Check if this is an orphan row with only A marks
                const hasAMarks = rowTexts.some(t => /^A{1,4}$/i.test(t));
                if (hasAMarks) {
                    orphanARows.push({ avgY, texts: rowTexts });
                }
            }
        }

        // Second pass: associate orphan A-mark rows with the nearest student row
        for (const orphan of orphanARows) {
            let closestStudent = null;
            let closestDist = Infinity;

            for (const student of studentRows) {
                const dist = Math.abs(orphan.avgY - student.avgY);
                if (dist < closestDist) {
                    closestDist = dist;
                    closestStudent = student;
                }
            }

            // Only associate if within ~80px (roughly same row area in the table)
            if (closestStudent && closestDist < 80) {
                console.log(`  Associating orphan A-marks (y=${orphan.avgY}) [${orphan.texts.join(', ')}] -> ${closestStudent.roll} (y=${closestStudent.avgY}, dist=${closestDist}px)`);
                closestStudent.hasAbsent = true;
            }
        }

        // Build result
        const allStudents = studentRows.map(s => ({
            rollNumber: s.roll,
            name: s.name,
            isAbsent: s.hasAbsent
        }));

        const absentStudents = allStudents.filter(s => s.isAbsent);

        console.log(`\nTotal students: ${allStudents.length}, Absent: ${absentStudents.length}`);
        console.log('Absent students:', absentStudents.map(s => `${s.rollNumber} (${s.name})`));

        const rollNumbers = absentStudents.map(s => s.rollNumber);

        return {
            rollNumbers,
            rawText,
            studentsFromImage: absentStudents,
            totalStudents: allStudents.length,
            absentCount: absentStudents.length
        };

    } catch (err) {
        console.error('OCR Error:', err.message);
        throw new Error('Failed to extract text from image: ' + err.message);
    }
}

module.exports = { extractRollNumbers };
