const vision = require('@google-cloud/vision');
const path = require('path');
require('dotenv').config();

const keyFilename = process.env.GOOGLE_CLOUD_KEY_PATH
    ? path.resolve(process.cwd(), process.env.GOOGLE_CLOUD_KEY_PATH)
    : './google-credentials.json';

const client = new vision.ImageAnnotatorClient({ keyFilename });

async function debug() {
    const imagePath = 'uploads/1770801429744-WhatsApp Image 2026-02-11 at 2.36.18 PM.jpeg';
    console.log('Analyzing:', imagePath);

    const [result] = await client.documentTextDetection(imagePath);
    const fta = result.fullTextAnnotation;

    if (!fta) { console.log('No text'); return; }

    // Extract all words with positions
    const words = [];
    for (const page of fta.pages) {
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

    // Group into rows
    words.sort((a, b) => a.y - b.y);
    const rows = [];
    let currentRow = [words[0]];

    for (let i = 1; i < words.length; i++) {
        if (Math.abs(words[i].y - currentRow[0].y) < 15) {
            currentRow.push(words[i]);
        } else {
            rows.push(currentRow);
            currentRow = [words[i]];
        }
    }
    if (currentRow.length > 0) rows.push(currentRow);

    rows.forEach(row => row.sort((a, b) => a.x - b.x));

    // Print all rows with roll numbers
    const rollPattern = /^\d{4,5}[A-Za-z]\d{4}$/i;
    let rowNum = 0;
    for (const row of rows) {
        const texts = row.map(w => w.text);
        const hasRoll = texts.some(t => rollPattern.test(t));
        if (hasRoll) {
            rowNum++;
            const yAvg = Math.round(row.reduce((s, w) => s + w.y, 0) / row.length);
            console.log(`ROW ${rowNum} (y=${yAvg}): ${texts.join(' | ')}`);
        }
    }

    console.log('\n--- ALL ROWS (showing attendance marks) ---');
    for (const row of rows) {
        const texts = row.map(w => w.text);
        const hasA = texts.some(t => /^A+$/i.test(t));
        if (hasA) {
            const yAvg = Math.round(row.reduce((s, w) => s + w.y, 0) / row.length);
            console.log(`A-ROW (y=${yAvg}): ${texts.join(' | ')}`);
        }
    }
}

debug().catch(console.error);
