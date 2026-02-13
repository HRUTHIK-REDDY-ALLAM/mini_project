const { extractRollNumbers } = require('./services/ocrService');
const path = require('path');

async function test() {
    const imagePath = process.argv[2];
    if (!imagePath) {
        console.log('Usage: node test-ocr.js <path-to-image>');
        process.exit(1);
    }

    console.log(`Processing ${imagePath}...`);
    try {
        const { rollNumbers, rawText } = await extractRollNumbers(imagePath);
        console.log('\n--- Raw Text ---');
        console.log(rawText);
        console.log('\n--- Extracted Roll Numbers ---');
        console.log(rollNumbers);
    } catch (err) {
        console.error('Test Failed:', err.message);
        if (err.details) console.error('Details:', err.details);
        if (err.code) console.error('Code:', err.code);
    }
}

test();
