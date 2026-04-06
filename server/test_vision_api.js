require('dotenv').config();
const { performOCR } = require('./services/ocrService');
const path = require('path');

const runTest = async () => {
    try {
        const imagePath = path.join(__dirname, 'uploads', 'attendance-1767976265668.png');
        console.log(`Testing Vision API with image: ${imagePath}`);

        const results = await performOCR(imagePath);
        console.log('--- Vision API Test Results ---');
        console.log('Extracted Roll Numbers:', results);
        console.log('--- Test Completed Successfully ---');
    } catch (error) {
        console.error('--- Vision API Test Failed ---');
        if (error.response && error.response.data) {
            console.error(JSON.stringify(error.response.data, null, 2));
        } else {
            console.error(error.message);
        }
    }
};

runTest();
