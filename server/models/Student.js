const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Student = sequelize.define('Student', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    rollNumber: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        field: 'roll_number'
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    class: {
        type: DataTypes.STRING,
        field: 'class'
    },
    section: {
        type: DataTypes.STRING,
    },
    year: {
        type: DataTypes.INTEGER,
    },
    department: {
        type: DataTypes.STRING,
    },
    parentName: {
        type: DataTypes.STRING,
        allowNull: false,
        field: 'parent_name'
    },
    parentPhone: {
        type: DataTypes.STRING,
        allowNull: false,
        field: 'parent_phone'
    },
    parentLanguage: {
        type: DataTypes.STRING,
        field: 'parent_language',
        defaultValue: 'english'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        field: 'is_active',
        defaultValue: true
    }
}, {
    tableName: 'students',
    timestamps: false
});

module.exports = Student;
