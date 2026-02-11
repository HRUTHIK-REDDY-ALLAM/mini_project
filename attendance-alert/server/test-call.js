const { makeCallWithRetry } = require('./services/callService');
const { pool } = require('./db');

async function test() {
    const toNumber = process.argv[2];
    if (!toNumber) {
        console.log('Usage: node test-call.js <phone-number>');
        process.exit(1);
    }

    try {
        console.log(`Looking up student for parent phone: ${toNumber}...`);
        const res = await pool.query('SELECT * FROM students WHERE parent_phone = $1 LIMIT 1', [toNumber]);

        let studentInfo;

        if (res.rows.length > 0) {
            const student = res.rows[0];
            console.log(`✅ Found Student: ${student.name} (${student.roll_number})`);
            studentInfo = {
                name: student.name,
                rollNumber: student.roll_number,
                class: student.class, // e.g., CS&IT
                section: student.section,
                date: new Date().toLocaleDateString(),
                subject: 'Test Subject'
            };
        } else {
            console.log('⚠️ No student found with this phone number. Using dummy data.');
            studentInfo = {
                name: 'Test Student',
                rollNumber: 'Unknown',
                class: 'Unknown',
                section: 'A',
                date: new Date().toLocaleDateString(),
                subject: 'Test Subject'
            };
        }

        console.log(`Initiating test call to ${toNumber}...`);
        console.log('Student Info:', studentInfo);

        // Test Call
        const result = await makeCallWithRetry(toNumber, studentInfo, 'telugu', 1);
        console.log('Call Result:', result);

        if (result.success) {
            console.log('✅ Call initiated successfully.');
        } else {
            console.log('❌ Call failed.');
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

test();
