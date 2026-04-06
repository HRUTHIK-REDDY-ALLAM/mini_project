const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AttendanceLog = sequelize.define('AttendanceLog', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    date: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    totalDetected: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    absenteesCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: 'Processed'
    }
});

module.exports = AttendanceLog;
