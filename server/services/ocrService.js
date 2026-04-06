const axios = require('axios');
const fs = require('fs');

const performOCR = async (imagePath) => {
    const GOOGLE_API_KEY = process.env.GOOGLE_VISION_API_KEY;

    if (!GOOGLE_API_KEY) {
        throw new Error('Missing GOOGLE_VISION_API_KEY in .env');
    }

    try {
        console.log(`OCR Service: Analyzing ${imagePath} using API Key...`);

        // 1. Convert image to Base64
        const imageFile = fs.readFileSync(imagePath);
        const encodedImage = Buffer.from(imageFile).toString('base64');

        // 2. Prepare Request Body
        const requestBody = {
            requests: [
                {
                    image: {
                        content: encodedImage
                    },
                    features: [
                        {
                            type: "TEXT_DETECTION"
                        }
                    ]
                }
            ]
        };

        // 3. Make REST API Call
        const url = `https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_API_KEY}`;
        const response = await axios.post(url, requestBody);

        const detections = response.data.responses[0].textAnnotations;

        if (!detections || detections.length === 0) {
            console.log('OCR Service: No text detected.');
            return [];
        }

        // 4. Get the full text
        const fullText = detections[0].description;
        console.log('OCR Raw Text:', fullText);

        // 5. Extract Roll Numbers using Regex
        // Pattern: 2 digits, 2 letters, 3 digits (e.g., 21CS101)
        const rollNumberPattern = /\b\d{2}[A-Z]{2}\d{3}\b/g;
        const matches = fullText.match(rollNumberPattern) || [];

        // Remove duplicates
        const uniqueRolls = [...new Set(matches)];

        console.log('OCR Service: Extracted Rolls:', uniqueRolls);
        return uniqueRolls;

    } catch (error) {
        console.error('OCR Service Error:', error.response ? error.response.data : error.message);
        throw error;
    }
};

module.exports = { performOCR };
