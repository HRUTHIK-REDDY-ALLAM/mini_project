const { Student } = require('./models');
const { connectDB, sequelize } = require('./config/db');

const checkStudent = async () => {
    await connectDB();

    try {
        console.log('Fetching all students from studentdetails table...');
        const students = await Student.findAll();

        if (students.length > 0) {
            console.log('------------------------------------------------');
            console.log(`Found ${students.length} students:`);
            console.log('------------------------------------------------');
            students.forEach(s => {
                console.log(`Roll Number: ${s.rollNumber}, Name: ${s.name}, Parent: ${s.parentName}, Contact: ${s.parentPhone}`);
            });
            console.log('------------------------------------------------');
        } else {
            console.log('------------------------------------------------');
            console.log('No students found in studentdetails table.');
            console.log('------------------------------------------------');
        }

    } catch (error) {
        console.error('Error checking students:', error);
    } finally {
        process.exit();
    }
};

checkStudent();
