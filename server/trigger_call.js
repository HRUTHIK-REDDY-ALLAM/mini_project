const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const path = require('path');

const API_URL = 'http://localhost:5000/api';
// Use the absolute path to the user's uploaded image
const IMAGE_PATH = 'C:/Users/hruth/.gemini/antigravity/brain/5d1973d0-f51d-4f38-83c9-0a7cd6c09869/uploaded_image_1767975919472.png';

const triggerCall = async () => {
    try {
        if (!fs.existsSync(IMAGE_PATH)) {
            console.error(`Error: Image file not found at ${IMAGE_PATH}`);
            return;
        }

        // 1. Ensure User Exists & Login
        try {
            await axios.post(`${API_URL}/auth/register`, {
                username: 'calltester',
                email: 'call@test.com',
                password: 'password123'
            });
        } catch (e) {
            // Ignore if exists
        }

        console.log('Logging in...');
        const loginRes = await axios.post(`${API_URL}/auth/login`, {
            email: 'call@test.com',
            password: 'password123'
        });
        const token = loginRes.data.token;
        console.log('Login successful.');

        // 2. Upload Image and Trigger Process
        console.log(`Uploading image from ${IMAGE_PATH}...`);
        const form = new FormData();
        form.append('image', fs.createReadStream(IMAGE_PATH));

        const uploadRes = await axios.post(`${API_URL}/upload`, form, {
            headers: {
                ...form.getHeaders(),
                Authorization: `Bearer ${token}`
            }
        });

        console.log('------------------------------------------------');
        console.log('Process Result:');
        console.log(JSON.stringify(uploadRes.data, null, 2));
        console.log('------------------------------------------------');

        if (uploadRes.data.callStatus && uploadRes.data.callStatus.length > 0) {
            console.log('Call Initiation Status:');
            uploadRes.data.callStatus.forEach(call => {
                console.log(`- Roll: ${call.rollNumber}, Status: ${call.status}`);
            });
        } else {
            console.log('No calls were initiated (maybe student was not identified or already marked present?)');
        }

    } catch (error) {
        console.error('Trigger Failed:', error.response ? error.response.data : error.message);
    }
};

triggerCall();
