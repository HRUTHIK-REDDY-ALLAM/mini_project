const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000/api';

async function runE2ETests() {
    console.log('--- Starting End-to-End & Edge Case Tests ---');

    // --- 8.2 Auth Edge Cases ---
    console.log('\n[8.2] Testing Auth Edge Cases...');

    // Wrong Password
    const failLogin = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'ithod@grietcollege.com', password: 'wrongpassword' })
    });
    if (failLogin.status === 401 || failLogin.status === 400) {
        console.log('✅ Correctly rejected wrong password.');
    } else {
        console.error('❌ Failed to reject wrong password:', failLogin.status);
    }

    // Login Success
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'ithod@grietcollege.com', password: 'password123' })
    });
    if (!loginRes.ok) {
        console.error('❌ Critical: Login failed.');
        return;
    }
    const { token } = await loginRes.json();
    console.log('✅ Login successful (Token received).');

    // Access protected route without token
    const noTokenRes = await fetch(`${BASE_URL}/attendance/students`);
    if (noTokenRes.status === 401 || noTokenRes.status === 403) {
        console.log('✅ Protected route rejected request without token.');
    } else {
        console.error('❌ Protected route allowed request without token:', noTokenRes.status);
    }

    // --- 8.3 OCR Edge Cases ---
    console.log('\n[8.3] Testing OCR Edge Cases...');
    const imagePath = path.join(__dirname, 'test-image.png');

    if (fs.existsSync(imagePath)) {
        try {
            const fileData = fs.readFileSync(imagePath);
            const blob = new Blob([fileData], { type: 'image/png' }); // Node 18+
            const formData = new FormData();
            formData.append('image', blob, 'test-image.png');

            const uploadRes = await fetch(`${BASE_URL}/attendance/upload`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            if (uploadRes.ok) {
                const data = await uploadRes.json();
                console.log('✅ Upload processed.');
                if (data.extractedRollNumbers.length === 0) {
                    console.log('✅ Correctly handled image with no roll numbers (empty list returned).');
                } else {
                    console.log(`ℹ️ Extracted ${data.extractedRollNumbers.length} roll numbers.`);
                }
            } else {
                console.error('❌ Upload failed:', await uploadRes.text());
            }
        } catch (e) {
            console.error('❌ Upload test error:', e.message);
        }
    } else {
        console.log('⚠️ test-image.png missing, skipping upload test.');
    }


    // --- 8.4 Call Edge Cases ---
    console.log('\n[8.4] Testing Call Edge Cases (Invalid Number)...');

    // We'll try to trigger a call for a student with an invalid number if we can mock it.
    // Or we can just test the route validation.

    // Empty roll numbers
    const emptyCallRes = await fetch(`${BASE_URL}/attendance/call`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ rollNumbers: [] })
    });

    if (emptyCallRes.status === 400) {
        console.log('✅ API correctly rejected empty roll number list.');
    } else {
        console.error('❌ API allowed empty roll number list:', emptyCallRes.status);
    }

    // Valid Call Trigger (Already tested in Step 6, but good to re-verify)
    console.log('\n[8.1] Happy Path Call Trigger...');
    const payload = {
        rollNumbers: ['23241A3309'], // Rohan Das
        subject: 'E2E Test Subject',
        date: new Date().toISOString().split('T')[0],
        period: 2
    };

    const callRes = await fetch(`${BASE_URL}/attendance/call`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (callRes.ok) {
        console.log('✅ Call trigger successful.');
        // Poll status once
        await new Promise(r => setTimeout(r, 2000));
        const statusRes = await fetch(`${BASE_URL}/attendance/status`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const statusData = await statusRes.json();
        console.log('✅ Status dashboard accessible.');
        console.log(`   Pending/In-Progress calls: ${statusData.summary.pending}`);
    } else {
        console.error('❌ Call trigger failed.');
    }

    console.log('\n--- E2E Tests Complete ---');
}

runE2ETests();
