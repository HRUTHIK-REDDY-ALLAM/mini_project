module.exports = (req, res) => {
    res.json({ status: 'ok', message: 'API is working', node: process.version });
};
