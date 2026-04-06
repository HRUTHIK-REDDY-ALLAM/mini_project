const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
// removed fetch import as node 22 has it globally

const BASE_URL = 'http://localhost:3000/api';

async function testUpload() {
    try {
        console.log('1. Logging in...');
        const loginRes = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'ithod@grietcollege.com', password: 'password123' })
        });

        if (!loginRes.ok) {
            console.error('Login failed:', await loginRes.text());
            return;
        }

        const { token } = await loginRes.json();
        console.log('Login successful. Token:', token.substring(0, 10) + '...');

        console.log('2. Uploading image...');
        const form = new FormData();
        form.append('image', fs.createReadStream('test-image.png'));

        const uploadRes = await fetch(`${BASE_URL}/attendance/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                ...form.getHeaders()
            },
            body: form
        });

        console.log('Status:', uploadRes.status);
        const text = await uploadRes.text();
        console.log('Response:', text);

    } catch (err) {
        console.error('Error:', err);
    }
}

testUpload();
