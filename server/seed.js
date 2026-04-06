const { sequelize, Student } = require('./models');
const { connectDB } = require('./config/db');

const seedData = async () => {
    await connectDB();

    // EDIT THIS LIST TO ADD/UPDATE STUDENTS
    const students = [
        // Format: { rollNumber, name, parentName, parentPhone, class, section }
        { rollNumber: '21CS101', name: 'John Doe', parentName: 'Mr. Doe', parentPhone: '+919999999999', class: 'CSE-A', section: 'A' },
        { rollNumber: '21CS102', name: 'Jane Smith', parentName: 'Mrs. Smith', parentPhone: '+918888888888', class: 'CSE-A', section: 'A' },
        { rollNumber: '21CS105', name: 'Alice Johnson', parentName: 'Mr. Johnson', parentPhone: '+917777777777', class: 'CSE-B', section: 'B' },
        // Add more students here...
    ];

    try {
        console.log('Seeding data...');
        // updateOnDuplicate: Updates existing records if rollNumber matches
        await Student.bulkCreate(students, {
            updateOnDuplicate: ['name', 'parentName', 'parentPhone', 'class', 'section']
        });
        console.log('Database updated successfully!');
        console.log(`Processed ${students.length} student records.`);
    } catch (error) {
        console.error('Error seeding data:', error);
    } finally {
        process.exit();
    }
};

seedData();
