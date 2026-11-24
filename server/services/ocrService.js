const axios = require('axios');
const fs = require('fs');

/**
 * OCR for attendance sheets using Google Cloud Vision (TEXT_DETECTION).
 *
 * Finds roll numbers on the sheet and the students marked ABSENT ("A" marks in the
 * attendance columns), using word bounding boxes to match each "A" to its row.
 *
 * Roll number format (GRIET): 23241A3309 (5 digits + 1 letter + 4 digits),
 * plus the short form 21CS101.
 */

const VISION_URL = 'https://vision.googleapis.com/v1/images:annotate';

const ROLL_PATTERN = /^\d{5}[A-Z]\d{4}$/;
const ROLL_PATTERN_ALT = /^\d{2}[A-Z]{2}\d{3,4}$/;

class OcrServiceError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'OcrServiceError';
        this.status = status; // HTTP status to return to the client
    }
}

/**
 * Send an image to Google Vision and return its text annotations.
 * @param {Buffer|string} image - image bytes, or a path to an image file
 */
async function annotateImage(image) {
    const apiKey = process.env.GOOGLE_VISION_API_KEY;
    if (!apiKey) {
        throw new OcrServiceError('OCR is not configured (GOOGLE_VISION_API_KEY is missing)', 503);
    }

    const bytes = Buffer.isBuffer(image) ? image : fs.readFileSync(image);

    let response;
    try {
        response = await axios.post(
            VISION_URL,
            {
                requests: [{
                    image: { content: bytes.toString('base64') },
                    features: [{ type: 'TEXT_DETECTION' }]
                }]
            },
            // Key goes in a header rather than the URL so it never shows up in URL/proxy logs.
            { headers: { 'x-goog-api-key': apiKey } }
        );
    } catch (error) {
        const apiError = error.response?.data?.error;
        console.error('Google Vision request failed:', apiError || error.message);
        const detail = apiError ? `${apiError.status || apiError.code}: ${apiError.message}` : error.message;
        throw new OcrServiceError(`Google Vision request failed (${detail})`, 502);
    }

    const result = response.data?.responses?.[0] || {};
    if (result.error) {
        throw new OcrServiceError(`Google Vision could not read the image (${result.error.message})`, 502);
    }
    return result.textAnnotations || [];
}

/**
 * Analyse Vision word annotations.
 * Returns every roll number found (with the name read from its row) and the absent ones.
 */
function analyzeWords(words) {
    // Step 1: roll numbers with positions
    const rollEntries = [];
    for (const word of words) {
        const text = word.description.trim();
        if (ROLL_PATTERN.test(text) || ROLL_PATTERN_ALT.test(text)) {
            rollEntries.push({ roll: text, y: getYCenter(word.boundingPoly), x: getXCenter(word.boundingPoly) });
        }
    }

    if (rollEntries.length === 0) {
        return { allRolls: [], absentRolls: [], studentsFromImage: [] };
    }

    rollEntries.sort((a, b) => a.y - b.y);

    // Step 2: row height → tolerance for "same row"
    const rowHeights = [];
    for (let i = 1; i < rollEntries.length; i++) {
        rowHeights.push(rollEntries[i].y - rollEntries[i - 1].y);
    }
    const avgRowHeight = rowHeights.length > 0
        ? rowHeights.reduce((a, b) => a + b, 0) / rowHeights.length
        : 30;
    const rowTolerance = avgRowHeight * 0.6;

    const closestRow = (y) => {
        let best = null;
        let bestDist = Infinity;
        for (const entry of rollEntries) {
            const dist = Math.abs(y - entry.y);
            if (dist < bestDist) {
                bestDist = dist;
                best = entry;
            }
        }
        return bestDist <= rowTolerance ? best : null;
    };

    // Step 3: "A" marks to the RIGHT of the roll number column (attendance columns)
    const avgRollX = rollEntries.reduce((sum, r) => sum + r.x, 0) / rollEntries.length;
    const absentSet = new Set();
    for (const word of words) {
        const text = word.description.trim().replace(/[''`.,]/g, '');
        if (!/^A{1,3}$/i.test(text)) continue; // "A", or merged marks like "AA"
        const x = getXCenter(word.boundingPoly);
        if (x <= avgRollX + 50) continue;
        const row = closestRow(getYCenter(word.boundingPoly));
        if (row) absentSet.add(row.roll);
    }

    // Step 4: student names — alphabetic words on the same row, right of the roll number
    const nameParts = new Map(rollEntries.map(r => [r.roll, []]));
    for (const word of words) {
        const text = word.description.trim();
        if (!/^[A-Za-z][A-Za-z.'-]+$/.test(text)) continue; // at least 2 letters
        if (/^[AP]+$/i.test(text)) continue;                // attendance marks, not names
        const x = getXCenter(word.boundingPoly);
        const row = closestRow(getYCenter(word.boundingPoly));
        if (row && x > row.x) nameParts.get(row.roll).push({ text, x });
    }
    const studentsFromImage = rollEntries.map(r => ({
        rollNumber: r.roll,
        name: nameParts.get(r.roll).sort((a, b) => a.x - b.x).map(p => p.text).join(' ') || null
    }));

    // Keep sheet order (top to bottom) for absentees
    const absentRolls = rollEntries.map(r => r.roll).filter(roll => absentSet.has(roll));

    return { allRolls: rollEntries.map(r => r.roll), absentRolls, studentsFromImage };
}

/**
 * Full OCR result for the upload route.
 * @param {Buffer|string} image - image bytes (from multer memory storage) or a file path
 */
async function extractRollNumbers(image) {
    const annotations = await annotateImage(image);
    if (annotations.length === 0) {
        return { rollNumbers: [], rawText: '', studentsFromImage: [], totalStudents: 0, absentCount: 0 };
    }

    const rawText = annotations[0].description || '';
    const { allRolls, absentRolls, studentsFromImage } = analyzeWords(annotations.slice(1));

    console.log(`OCR: ${allRolls.length} roll number(s) found, ${absentRolls.length} marked absent`);

    return {
        rollNumbers: absentRolls,
        rawText,
        studentsFromImage,
        totalStudents: allRolls.length,
        absentCount: absentRolls.length
    };
}

/**
 * Legacy API used by controllers/uploadController.js (server.js backend):
 * returns only the absent roll numbers.
 */
async function performOCR(image) {
    const { rollNumbers } = await extractRollNumbers(image);
    return rollNumbers;
}

function getYCenter(boundingPoly) {
    const ys = boundingPoly.vertices.map(v => v.y || 0);
    return (Math.min(...ys) + Math.max(...ys)) / 2;
}

function getXCenter(boundingPoly) {
    const xs = boundingPoly.vertices.map(v => v.x || 0);
    return (Math.min(...xs) + Math.max(...xs)) / 2;
}

module.exports = { extractRollNumbers, performOCR, analyzeWords, OcrServiceError };
