// Centralized key loading from environment - avoid hardcoded secrets
require('dotenv').config(); // dev only—ensure .env is not committed to source control

module.exports = {
  API_KEY: process.env.API_KEY || null,
};
