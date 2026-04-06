const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Student = sequelize.define('Student', {
    rollNumber: {
        type: DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
        field: 'Roll Number'
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        field: 'Name'
    },
    parentName: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "Parent's Name"
    },
    parentPhone: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "Parent's Contact"
    }
}, {
    tableName: 'studentdetails',
    timestamps: false
});

module.exports = Student;
