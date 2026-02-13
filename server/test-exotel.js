const { makeCall } = require('./services/callService');

async function testExotel() {
    try {
        console.log('Testing Exotel Call...');
        const sid = await makeCall('+919491370026', {}, 'telugu'); // Calling User
        console.log('Success! SID:', sid);
    } catch (err) {
        console.error('Test Failed:', err.message);
    }
}

testExotel();
