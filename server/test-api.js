const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000/api';
let TOKEN = '';

async function runTests() {
    console.log('--- Starting API Integration Tests ---');

    // 1. Login
    console.log('\n1. Logging in...');
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'ithod@grietcollege.com', password: 'password123' }) // From seed.js
    });

    if (loginRes.ok) {
        const data = await loginRes.json();
        TOKEN = data.token;
        console.log('✅ Login successful');
    } else {
        console.error('❌ Login failed:', await loginRes.text());
        return;
    }

    // 2. Test /students
    console.log('\n2. Fetching Students list...');
    const studentsRes = await fetch(`${BASE_URL}/attendance/students`, {
        headers: { 'Authorization': `Bearer ${TOKEN}` }
    });
    if (studentsRes.ok) {
        const students = await studentsRes.json();
        console.log(`✅ Fetched ${students.length} students`);
    } else {
        console.error('❌ Fetch students failed:', await studentsRes.text());
    }

    // 3. Test /upload
    console.log('\n3. Testing Image Upload (OCR)...');
    const imagePath = path.join(__dirname, 'test-image.png');
    if (!fs.existsSync(imagePath)) {
        console.log('⚠️ test-image.png not found, skipping upload test. Please ensure test-image.png exists.');
    } else {
        try {
            const fileData = fs.readFileSync(imagePath);
            const blob = new Blob([fileData], { type: 'image/png' });
            const formData = new FormData();
            formData.append('image', blob, 'test-image.png');

            const uploadRes = await fetch(`${BASE_URL}/attendance/upload`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${TOKEN}` },
                body: formData
            });

            if (uploadRes.ok) {
                const ocrData = await uploadRes.json();
                console.log('✅ Upload successful');
                console.log('   Raw Text Length:', ocrData.rawText.length);
                console.log('   Extracted Rolls:', ocrData.extractedRollNumbers);
            } else {
                console.error('❌ Upload failed:', await uploadRes.text());
            }
        } catch (e) {
            console.error('❌ Upload test error (Node FormData support?):', e.message);
        }
    }

    // 4. Test /call (Trigger Call)
    console.log('\n4. Testing Call Trigger...');
    // Using seed data student
    const payload = {
        rollNumbers: ['23241A3309'], // Rohan Das from seed.js
        subject: 'Test Subject',
        date: new Date().toISOString().split('T')[0],
        period: 1
    };

    const callRes = await fetch(`${BASE_URL}/attendance/call`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TOKEN}`
        },
        body: JSON.stringify(payload)
    });

    if (callRes.ok) {
        console.log('✅ Call trigger successful:', await callRes.json());
    } else {
        console.error('❌ Call trigger failed:', await callRes.text());
    }

    // 5. Test /status
    console.log('\n5. Checking Status...');
    // Wait a moment for background interaction
    await new Promise(r => setTimeout(r, 2000));

    const statusRes = await fetch(`${BASE_URL}/attendance/status`, {
        headers: { 'Authorization': `Bearer ${TOKEN}` }
    });

    if (statusRes.ok) {
        const statusData = await statusRes.json();
        console.log('✅ Status fetch successful');
        console.log('   Summary:', statusData.summary);
        if (statusData.records.length > 0) {
            console.log('   Latest Record Status:', statusData.records[0].call_status);
        }
    } else {
        console.error('❌ Status fetch failed:', await statusRes.text());
    }
}

// Start server if not running?
// I'll assume I need to run this script while server is running.
// Or I can't start server here because it blocks.
// I will run server in background via command, then run this.

runTests();
