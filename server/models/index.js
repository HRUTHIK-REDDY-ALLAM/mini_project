const { sequelize } = require('../config/db');
const User = require('./User');
const Student = require('./Student');
const AttendanceLog = require('./AttendanceLog');

const initModels = async () => {
    // Associations can be defined here
    // Student.hasMany(AttendanceLog); 
    // For now, standalone logs are fine.
    await sequelize.sync();
};

module.exports = { User, Student, AttendanceLog, initModels };
