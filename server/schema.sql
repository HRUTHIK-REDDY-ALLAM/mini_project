-- faculty table
CREATE TABLE IF NOT EXISTS faculty (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    department VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);

-- students table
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

-- attendance table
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

-- call_logs table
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

-- indexes
CREATE INDEX IF NOT EXISTS idx_students_roll_number ON students (roll_number);

CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (date);

CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON attendance (student_id);

CREATE INDEX IF NOT EXISTS idx_call_logs_call_status ON call_logs (call_status);