const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const DATABASE_URL = 'postgresql://neondb_owner:npg_GXiCPQWdq7t1@ep-mute-rain-ahed92u0-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function setup() {
    const client = new Client({
        connectionString: DATABASE_URL,
        ssl: { rejectUnauthorized: false }
    });

    try {
        await client.connect();
        console.log('✅ Connected to Neon PostgreSQL');

        // Run schema
        const schema = `
            CREATE TABLE IF NOT EXISTS faculty (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                department VARCHAR(100),
                created_at TIMESTAMP DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS students (
                id SERIAL PRIMARY KEY,
                roll_number VARCHAR(20) UNIQUE NOT NULL,
                name VARCHAR(100) NOT NULL,
                class VARCHAR(50) NOT NULL,
                section VARCHAR(10) NOT NULL,
                year INTEGER NOT NULL,
                department VARCHAR(100) NOT NULL,
                parent_name VARCHAR(100) NOT NULL,
                parent_phone VARCHAR(15) NOT NULL,
                parent_language VARCHAR(20) DEFAULT 'telugu',
                is_active BOOLEAN DEFAULT true
            );

            CREATE TABLE IF NOT EXISTS attendance (
                id SERIAL PRIMARY KEY,
                student_id INTEGER REFERENCES students (id),
                roll_number VARCHAR(20) NOT NULL,
                date DATE NOT NULL,
                subject VARCHAR(100),
                period INTEGER,
                marked_by INTEGER REFERENCES faculty (id),
                created_at TIMESTAMP DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS call_logs (
                id SERIAL PRIMARY KEY,
                attendance_id INTEGER REFERENCES attendance (id),
                parent_phone VARCHAR(15) NOT NULL,
                language VARCHAR(20) NOT NULL,
                call_status VARCHAR(30) DEFAULT 'pending',
                attempt_number INTEGER DEFAULT 0,
                twilio_call_sid VARCHAR(100),
                failure_reason VARCHAR(255),
                call_duration INTEGER,
                called_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT NOW()
            );

            CREATE INDEX IF NOT EXISTS idx_students_roll_number ON students (roll_number);
            CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (date);
            CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON attendance (student_id);
            CREATE INDEX IF NOT EXISTS idx_call_logs_call_status ON call_logs (call_status);

            -- Sequelize Users table (used by the auth system)
            CREATE TABLE IF NOT EXISTS "Users" (
                id SERIAL PRIMARY KEY,
                username VARCHAR(255) NOT NULL UNIQUE,
                email VARCHAR(255) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(255) DEFAULT 'faculty',
                "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        `;

        await client.query(schema);
        console.log('✅ Schema created successfully');

        // Create admin user
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('Admin@123', salt);

        // Check if user already exists
        const existing = await client.query('SELECT id FROM "Users" WHERE email = $1', ['admin@attendance.com']);
        if (existing.rows.length > 0) {
            console.log('ℹ️  Admin user already exists');
        } else {
            await client.query(
                'INSERT INTO "Users" (username, email, password, role, "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, NOW(), NOW())',
                ['admin', 'admin@attendance.com', hashedPassword, 'faculty']
            );
            console.log('✅ Admin user created');
        }

        // Also insert into faculty table
        const existingFaculty = await client.query('SELECT id FROM faculty WHERE email = $1', ['admin@attendance.com']);
        if (existingFaculty.rows.length > 0) {
            console.log('ℹ️  Faculty record already exists');
        } else {
            await client.query(
                'INSERT INTO faculty (name, email, password_hash, department) VALUES ($1, $2, $3, $4)',
                ['Admin', 'admin@attendance.com', hashedPassword, 'CSE']
            );
            console.log('✅ Faculty record created');
        }

        // Seed some sample students
        const students = [
            ['21CS101', 'John Doe', 'CSE-A', 'A', 3, 'CSE', 'Mr. Doe', '+919999999999'],
            ['21CS102', 'Jane Smith', 'CSE-A', 'A', 3, 'CSE', 'Mrs. Smith', '+918888888888'],
            ['21CS105', 'Alice Johnson', 'CSE-B', 'B', 3, 'CSE', 'Mr. Johnson', '+917777777777'],
        ];

        for (const s of students) {
            const exists = await client.query('SELECT id FROM students WHERE roll_number = $1', [s[0]]);
            if (exists.rows.length === 0) {
                await client.query(
                    'INSERT INTO students (roll_number, name, class, section, year, department, parent_name, parent_phone) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
                    s
                );
            }
        }
        console.log('✅ Sample students seeded');

        console.log('\n🎉 Database setup complete!');
        console.log('\n📋 Login Credentials:');
        console.log('   Email:    admin@attendance.com');
        console.log('   Password: Admin@123');

    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        await client.end();
        process.exit(0);
    }
}

setup();
