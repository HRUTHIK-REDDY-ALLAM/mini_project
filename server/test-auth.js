// Native fetch in Node 18+
// No need to require node-fetch

const BASE_URL = 'http://localhost:3000/api/auth';

async function testAuth() {
    console.log('--- Testing Auth Routes ---');

    // 1. Register
    console.log('\n1. Testing Register...');
    const uniqueEmail = `test_${Date.now()}@example.com`;
    const registerPayload = {
        name: 'Test Faculty',
        email: uniqueEmail,
        password: 'password123',
        department: 'CSE'
    };

    try {
        const registerRes = await fetch(`${BASE_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(registerPayload)
        });

        console.log(`Register Status: ${registerRes.status}`);
        if (registerRes.status === 201) {
            console.log('✅ Register success');
        } else {
            console.log('❌ Register failed:', await registerRes.text());
        }

        // 2. Login
        console.log('\n2. Testing Login...');
        const loginRes = await fetch(`${BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: uniqueEmail,
                password: 'password123'
            })
        });

        console.log(`Login Status: ${loginRes.status}`);
        let token = null;

        if (loginRes.status === 200) {
            const data = await loginRes.json();
            token = data.token;
            console.log('✅ Login success. Token received.');
        } else {
            console.log('❌ Login failed:', await loginRes.text());
            return;
        }

        // 3. Get Me (Protected)
        console.log('\n3. Testing GET /me (Protected)...');
        const meRes = await fetch(`${BASE_URL}/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        console.log(`Me Status: ${meRes.status}`);
        if (meRes.status === 200) {
            const meData = await meRes.json();
            console.log('✅ /me success:', meData);
        } else {
            console.log('❌ /me failed:', await meRes.text());
        }

        // 4. Get Me (Unauthenticated)
        console.log('\n4. Testing GET /me (No Token)...');
        const noTokenRes = await fetch(`${BASE_URL}/me`);
        console.log(`No Token Status: ${noTokenRes.status}`);

        if (noTokenRes.status === 401) {
            console.log('✅ Rejected correctly (401)');
        } else {
            console.log('❌ Failed: Should be 401 but got', noTokenRes.status);
        }
    } catch (err) {
        console.error('Test Execution Error:', err);
    }
}

testAuth();
