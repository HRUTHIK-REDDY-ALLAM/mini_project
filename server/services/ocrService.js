const axios = require('axios');
const fs = require('fs');

/**
 * Perform OCR on an attendance sheet image and return ONLY the roll numbers
 * of students marked as ABSENT (marked with "A" in attendance columns).
 *
 * Uses Google Vision DOCUMENT_TEXT_DETECTION with positional bounding box data
 * to correlate "A" marks with student rows.
 *
 * Roll number format (GRIET): 23241A3309 (5 digits + 1 letter + 4 digits)
 */

const performOCR = async (imagePath) => {
    const GOOGLE_API_KEY = process.env.GOOGLE_VISION_API_KEY;

    if (!GOOGLE_API_KEY) {
        throw new Error('Missing GOOGLE_VISION_API_KEY in .env');
    }

    try {
        console.log(`\n========== OCR SERVICE START ==========`);
        console.log(`Analyzing: ${imagePath}`);

        // 1. Convert image to Base64
        const imageFile = fs.readFileSync(imagePath);
        const encodedImage = Buffer.from(imageFile).toString('base64');

        // 2. Use TEXT_DETECTION — gives us individual word bounding boxes
        const requestBody = {
            requests: [
                {
                    image: { content: encodedImage },
                    features: [{ type: "TEXT_DETECTION" }]
                }
            ]
        };

        // 3. Make API call
        const url = `https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_API_KEY}`;
        const response = await axios.post(url, requestBody);

        const result = response.data.responses[0];
        const annotations = result.textAnnotations;

        if (!annotations || annotations.length === 0) {
            console.log('OCR: No text detected in image.');
            return [];
        }

        // Full text (first annotation)
        const fullText = annotations[0].description;
        console.log('\n--- RAW OCR TEXT ---');
        console.log(fullText);
        console.log('--- END RAW TEXT ---\n');

        // Individual word annotations (skip first which is the full text)
        const words = annotations.slice(1);

        // 4. Find absent students using positional analysis
        const absentRolls = findAbsentByPosition(words);

        console.log(`\n✅ RESULT: ${absentRolls.length} absent student(s) detected:`);
        absentRolls.forEach(r => console.log(`   • ${r}`));
        console.log(`========== OCR SERVICE END ==========\n`);

        return absentRolls;

    } catch (error) {
        console.error('OCR Service Error:', error.response ? error.response.data : error.message);
        throw error;
    }
};

/**
 * Use positional bounding boxes to associate "A" marks with student rows.
 *
 * Strategy:
 * 1. Find all roll number annotations and their Y positions (vertical center)
 * 2. Find all standalone "A" annotations and their Y positions
 * 3. For each "A" mark, find which roll number row it belongs to (closest Y match)
 * 4. Return roll numbers that have at least one "A" mark on their row
 */
function findAbsentByPosition(words) {
    // Roll number patterns
    const rollPattern = /^\d{5}[A-Z]\d{4}$/;
    const rollPatternAlt = /^\d{2}[A-Z]{2}\d{3,4}$/;

    // Step 1: Collect all roll numbers with their Y positions
    const rollEntries = [];
    for (const word of words) {
        const text = word.description.trim();
        if (rollPattern.test(text) || rollPatternAlt.test(text)) {
            const yCenter = getYCenter(word.boundingPoly);
            const xCenter = getXCenter(word.boundingPoly);
            rollEntries.push({ roll: text, y: yCenter, x: xCenter });
        }
    }

    if (rollEntries.length === 0) {
        console.log('No roll numbers found in image.');
        return [];
    }

    // Sort by Y position (top to bottom)
    rollEntries.sort((a, b) => a.y - b.y);

    console.log(`Found ${rollEntries.length} roll numbers:`);
    rollEntries.forEach(r => console.log(`  ${r.roll} at Y=${r.y}`));

    // Step 2: Find the X boundary — roll numbers are in the left portion
    // "A" marks are to the RIGHT of roll numbers and names (in attendance columns)
    const avgRollX = rollEntries.reduce((sum, r) => sum + r.x, 0) / rollEntries.length;

    // Step 3: Collect all standalone "A" annotations to the right of the name column
    const aMarks = [];
    for (const word of words) {
        const text = word.description.trim().replace(/[''`.,]/g, '');
        // Check for "A" marks — single "A" character, or "AA", "AAA" (merged marks)
        if (/^[AaÀÁÂÃ]{1,3}$/i.test(text) && text.toUpperCase() === 'A'.repeat(text.length)) {
            const yCenter = getYCenter(word.boundingPoly);
            const xCenter = getXCenter(word.boundingPoly);

            // Only consider "A" marks that are to the RIGHT of the roll number column
            // (attendance columns are further right than the roll number)
            if (xCenter > avgRollX + 50) {
                aMarks.push({ text, y: yCenter, x: xCenter });
            }
        }
    }

    console.log(`\nFound ${aMarks.length} 'A' marks in attendance columns:`);
    aMarks.forEach(a => console.log(`  "${a.text}" at Y=${a.y}, X=${a.x}`));

    // Step 4: Associate each "A" mark with the closest roll number row
    const absentSet = new Set();

    // Calculate row heights — distance between consecutive roll numbers
    const rowHeights = [];
    for (let i = 1; i < rollEntries.length; i++) {
        rowHeights.push(rollEntries[i].y - rollEntries[i - 1].y);
    }
    const avgRowHeight = rowHeights.length > 0
        ? rowHeights.reduce((a, b) => a + b, 0) / rowHeights.length
        : 30; // fallback

    const rowTolerance = avgRowHeight * 0.6; // Y distance tolerance for same row

    console.log(`\nAvg row height: ${avgRowHeight.toFixed(1)}px, tolerance: ${rowTolerance.toFixed(1)}px`);
    console.log('\n--- MATCHING A-MARKS TO ROWS ---');

    for (const aMark of aMarks) {
        let closestRoll = null;
        let closestDist = Infinity;

        for (const roll of rollEntries) {
            const dist = Math.abs(aMark.y - roll.y);
            if (dist < closestDist) {
                closestDist = dist;
                closestRoll = roll;
            }
        }

        if (closestRoll && closestDist <= rowTolerance) {
            console.log(`  "${aMark.text}" (Y=${aMark.y}) → ${closestRoll.roll} (Y=${closestRoll.y}, dist=${closestDist.toFixed(1)})`);
            absentSet.add(closestRoll.roll);
        } else {
            console.log(`  "${aMark.text}" (Y=${aMark.y}) → NO MATCH (closest dist=${closestDist.toFixed(1)})`);
        }
    }

    console.log('--- END MATCHING ---');

    return Array.from(absentSet);
}

/**
 * Get the vertical center of a bounding polygon
 */
function getYCenter(boundingPoly) {
    const vertices = boundingPoly.vertices;
    const ys = vertices.map(v => v.y || 0);
    return (Math.min(...ys) + Math.max(...ys)) / 2;
}

/**
 * Get the horizontal center of a bounding polygon
 */
function getXCenter(boundingPoly) {
    const vertices = boundingPoly.vertices;
    const xs = vertices.map(v => v.x || 0);
    return (Math.min(...xs) + Math.max(...xs)) / 2;
}

module.exports = { performOCR };
