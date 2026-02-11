const { pool } = require('./db');
const bcrypt = require('bcryptjs');

const seed = async () => {
    try {
        console.log('Starting seed process...');

        // Clear existing data (optional, but good for idempotent runs)
        await pool.query('TRUNCATE TABLE call_logs, attendance, students, faculty RESTART IDENTITY CASCADE');

        // 1. Seed Faculty
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash('password123', salt);

        const facultyQuery = `
      INSERT INTO faculty (name, email, password_hash, department)
      VALUES ($1, $2, $3, $4)
      RETURNING id;
    `;
        const facultyValues = ['Dr. Nagendra', 'ithod@grietcollege.com', passwordHash, 'CSE'];
        const facultyResult = await pool.query(facultyQuery, facultyValues);
        console.log(`✅ Seeded faculty: Dr. Nagendra (ID: ${facultyResult.rows[0].id})`);

        // 2. Seed Students (Imported from user image)
        const baseStudents = [
            ['23241A3301', 'AASARI GNANESHWAR'],
            ['23241A3302', 'ABBAGANI EESHA AISHWARYA'],
            ['23241A3303', 'ADDANDI AKSHAJ REDDY'],
            ['23241A3304', 'AITHA VARSHITH'],
            ['23241A3305', 'AKHIL KOGANTI'],
            ['23241A3306', 'AKKENAPALLY VARUN TEJA'],
            ['23241A3307', 'AKUPALLI HARINI'],
            ['23241A3308', 'ALAKUNTLA AJAY KUMAR'],
            ['23241A3309', 'ALLAM BALA INNA HRUTHIK REDDY'], // User (Fixed below)
            ['23241A3310', 'ANUGU RAMAKRISHNA REDDY'],
            ['23241A3311', 'ARROJU LAXMIPRAHAS'],
            ['23241A3312', 'ARYA BANDA'],
            ['23241A3313', 'BABY VENKATA SWAPNIKA BAPATU'],
            ['23241A3314', 'BANDI KEERTHANA'],
            ['23241A3315', 'BANOTH PRIYANKA'],
            ['23241A3316', 'BODA VENU'],
            ['23241A3317', 'CHATLA BHAGAT'],
            ['23241A3318', 'CHERUKURI AASRITHA'],
            ['23241A3319', 'CHILIVERU SNEHA'],
            ['23241A3320', 'CHINNELA MAHESH BABU'],
            ['23241A3321', 'CHITYALA SRAKSHIN'],
            ['23241A3322', 'DANTHULURI JAHNAVI'],
            ['23241A3323', 'DASARI SHIVAKRISHNA'],
            ['23241A3324', 'DEKONDA MANASA'],
            ['23241A3325', 'DHANAVATH SHIVA'],
            ['23241A3326', 'DONDAPATI SARAH'],
            ['23241A3327', 'DOSAPALLY VARUN REDDY'],
            ['23241A3328', 'GAMPA SAI RISHITH']
        ];

        const generatePhone = () => '+91' + Math.floor(9000000000 + Math.random() * 900000000).toString();

        const studentsData = baseStudents.map(s => {
            // User's record
            if (s[0] === '23241A3309') {
                return [s[0], s[1], 'CS&IT', 'A', 3, 'CS&IT', 'Bala Inna Reddy', '+919491370026', 'telugu'];
            }
            // Specific Parent Phone for 23241A3321
            if (s[0] === '23241A3321') {
                return [s[0], s[1], 'CS&IT', 'A', 3, 'CS&IT', 'Parent', '+918341606749', 'telugu'];
            }
            // Randomize others
            return [
                s[0],
                s[1],
                'CS&IT', 'A', 3, 'CS&IT',
                `Parent of ${s[1].split(' ')[0]}`, // Name
                generatePhone(), // Phone
                Math.random() > 0.5 ? 'english' : 'telugu' // Language
            ];
        });

        const studentQuery = `
      INSERT INTO students (roll_number, name, class, section, year, department, parent_name, parent_phone, parent_language)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `;

        for (const student of studentsData) {
            await pool.query(studentQuery, student);
        }
        console.log(`✅ Seeded ${studentsData.length} students`);

        console.log('Seed process completed successfully.');
        process.exit(0);
    } catch (err) {
        console.error('❌ Seed failed:', err);
        process.exit(1);
    }
};

seed();
