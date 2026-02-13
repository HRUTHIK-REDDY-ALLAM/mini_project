const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const setup = async () => {
    const dbConfig = {
        connectionString: process.env.DATABASE_URL,
    };

    // 1. Create Database if strictly necessary (Step 2.1)
    // We need to connect to 'postgres' db first to create a new db.
    // Parse the connection string to switch db name
    let adminConnectionString = process.env.DATABASE_URL;
    if (adminConnectionString.includes('/attendance_alert_db')) {
        // Replace with 'postgres' to connect to default db
        adminConnectionString = adminConnectionString.replace('/attendance_alert_db', '/postgres');
    } else if (adminConnectionString.includes('/attendance_db')) { // Handle the default env value I set
        adminConnectionString = adminConnectionString.replace('/attendance_db', '/postgres');
    } else {
        // Fallback
        console.log('⚠️  Could not determine database name from URL. Trying to connect directly...');
    }

    const client = new Client({ connectionString: adminConnectionString });

    try {
        await client.connect();
        console.log('✅ Connected to Postgres (admin)...');

        // Check if db exists
        const res = await client.query("SELECT 1 FROM pg_database WHERE datname = 'attendance_alert_db'");
        if (res.rowCount === 0) {
            console.log('Creating database attendance_alert_db...');
            await client.query('CREATE DATABASE attendance_alert_db');
            console.log('✅ Database created.');
        } else {
            console.log('ℹ️  Database attendance_alert_db already exists.');
        }
        await client.end();

    } catch (err) {
        console.error('❌ Failed to connect/create database. Make sure you have updated .env with correct credentials.');
        console.error(err);
        // Continue anyway? The user might have created it manually.
    }

    // 2. Run Schema (Step 2.2 - 2.6)
    // Now connect to the target database
    // We need to make sure the env var points to the right db now.
    // The user might have left it as `attendance_db` in .env, but we want `attendance_alert_db`.
    // I will force the connection to `attendance_alert_db` for this script.
    let targetConnectionString = process.env.DATABASE_URL;
    if (targetConnectionString.includes('/attendance_db')) {
        targetConnectionString = targetConnectionString.replace('/attendance_db', '/attendance_alert_db');
    }

    const dbClient = new Client({ connectionString: targetConnectionString });

    try {
        await dbClient.connect();
        console.log('✅ Connected to attendance_alert_db...');

        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        await dbClient.query(schemaSql);
        console.log('✅ Schema executed successfully (Tables created).');

        await dbClient.end();
        process.exit(0);

    } catch (err) {
        console.error('❌ Schema execution failed:', err);
        process.exit(1);
    }
};

setup();
