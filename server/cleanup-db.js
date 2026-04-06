const { pool } = require('./db');

async function cleanup() {
    try {
        const res = await pool.query('SELECT id, roll_number FROM students');
        // Regex: 5 digits + 1 letter + 4 digits
        const regex = /^\d{5}[A-Za-z]\d{4}$/;

        const invalidIds = res.rows
            .filter(s => !regex.test(s.roll_number))
            .map(s => s.id);

        if (invalidIds.length > 0) {
            console.log(`Found ${invalidIds.length} invalid students (out of ${res.rows.length}). Deleting...`);
            console.log('Invalid Sample:', res.rows.find(s => !regex.test(s.roll_number)).roll_number);

            const placeholders = invalidIds.map((_, i) => `$${i + 1}`).join(',');

            // 1. Get attendance IDs to delete call_logs
            // actually we can do subquery

            // Delete Call Logs
            const deleteLogsQuery = `
        DELETE FROM call_logs 
        WHERE attendance_id IN (
            SELECT id FROM attendance WHERE student_id IN (${placeholders})
        )
      `;
            await pool.query(deleteLogsQuery, invalidIds);
            console.log('Deleted related call logs.');

            // Delete Attendance
            await pool.query(`DELETE FROM attendance WHERE student_id IN (${placeholders})`, invalidIds);
            console.log('Deleted related attendance records.');

            // Delete Students
            await pool.query(`DELETE FROM students WHERE id IN (${placeholders})`, invalidIds);
            console.log(`Deleted ${invalidIds.length} students.`);

        } else {
            console.log('No invalid records found. All roll numbers match the format.');
        }
    } catch (err) {
        console.error('Cleanup Error:', err);
    } finally {
        pool.end();
    }
}

cleanup();
