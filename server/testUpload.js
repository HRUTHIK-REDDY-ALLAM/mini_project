const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const path = require('path');

const API_URL = 'http://localhost:5000/api';

const testUpload = async () => {
    try {
        // 1. Create Dummy Image
        const imagePath = path.join(__dirname, 'test_attendance.png');
        if (!fs.existsSync(imagePath)) {
            // Create a dummy file
            fs.writeFileSync(imagePath, 'dummy image content');
        }

        // 2. Login to get token
        console.log('Logging in...');
        // Ensure this user exists (from seeded logic or manual creation)
        // We will create a fresh user just in case
        try {
            await axios.post(`${API_URL}/auth/register`, {
                username: 'uploadtester',
                email: 'upload@test.com',
                password: 'password123'
            });
        } catch (e) {
            // Ignore if exists
        }

        const loginRes = await axios.post(`${API_URL}/auth/login`, {
            email: 'upload@test.com',
            password: 'password123'
        });
        const token = loginRes.data.token;
        console.log('Login successful. Token obtained.');

        // 3. Upload Image
        console.log('Uploading image...');
        const form = new FormData();
        form.append('image', fs.createReadStream(imagePath));

        const uploadRes = await axios.post(`${API_URL}/upload`, form, {
            headers: {
                ...form.getHeaders(),
                Authorization: `Bearer ${token}`
            }
        });

        console.log('Upload Response:', JSON.stringify(uploadRes.data, null, 2));

    } catch (error) {
        console.error('Test Failed:', error.response ? error.response.data : error.message);
    }
};

testUpload();
