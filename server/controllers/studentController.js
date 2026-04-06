const { Student } = require('../models');

// Get all students
const getAllStudents = async (req, res) => {
    try {
        const students = await Student.findAll({
            order: [['rollNumber', 'ASC']]
        });
        res.json(students);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// Add a new student
const addStudent = async (req, res) => {
    const { rollNumber, name, parentName, parentPhone, class: className, section } = req.body;

    if (!rollNumber || !name || !parentName || !parentPhone) {
        return res.status(400).json({ message: 'Please provide all required fields' });
    }

    try {
        // Check if exists by roll number
        const exists = await Student.findOne({ where: { rollNumber } });
        if (exists) {
            return res.status(400).json({ message: 'Student with this Roll Number already exists' });
        }

        const newStudent = await Student.create({
            rollNumber,
            name,
            parentName,
            parentPhone,
            class: className,
            section
        });

        res.status(201).json(newStudent);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error adding student' });
    }
};

// Delete a student by roll number
const deleteStudent = async (req, res) => {
    const { id } = req.params; // id here is the roll number from the frontend

    try {
        const student = await Student.findOne({ where: { rollNumber: id } });
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        await student.destroy();
        res.json({ message: 'Student removed' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error deleting student' });
    }
};

module.exports = { getAllStudents, addStudent, deleteStudent };
