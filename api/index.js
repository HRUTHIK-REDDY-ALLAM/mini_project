const path = require('path');

// Load .env
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '../server/.env') });

// Import the Express app
const app = require('../server/index.js');

// Export as Vercel serverless function
module.exports = app;
