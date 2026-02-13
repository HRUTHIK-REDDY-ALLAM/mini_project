const BASE_URL = 'http://localhost:3000/api';

async function checkStatus() {
    try {
        console.log('Fetching status...');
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

        const statusRes = await fetch(`${BASE_URL}/attendance/status`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await statusRes.json();
        console.log('--- Call Status Report ---');
        console.log(`Total Records Today: ${data.records.length}`);
        data.records.slice(0, 10).forEach(r => {
            console.log(`Roll: ${r.roll_number} | Status: ${r.call_status}`);
            if (r.failure_reason) console.log(`   Error: ${r.failure_reason}`);
        });

    } catch (err) {
        console.error('Error:', err);
    }
}

checkStatus();
