const { AttendanceLog } = require('../models');

const getHistory = async (req, res) => {
    try {
        const logs = await AttendanceLog.findAll({
            order: [['date', 'DESC']]
        });
        res.json(logs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching history' });
    }
};

module.exports = { getHistory };
