// Secure backend replacement for SQL injection and IDOR mitigation
const express = require('express');
const mysql = require('mysql2/promise');
const helmet = require('helmet');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');

dotenv.config();
const app = express();
app.use(helmet());
app.use(express.json());

// Create a connection pool with credentials from env
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'app',
});

// Example middleware to authenticate user (JWT)
function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).send({ error: 'Missing token' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).send({ error: 'Invalid token' });
  }
}

// Safe query with parameterized statements
app.get('/user', authenticate, async (req, res) => {
  const { name } = req.query;
  // Use prepared statements to avoid SQL injection
  try {
    const [rows] = await pool.execute('SELECT id, name, email FROM users WHERE name = ?', [name]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: 'Internal server error' });
  }
});

// IDOR safe endpoint: get user's own profile only
app.get('/me', authenticate, async (req, res) => {
  const userId = req.user.id; // coming from JWT
  try {
    const [rows] = await pool.execute('SELECT id, name, email FROM users WHERE id = ?', [userId]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: 'Internal server error' });
  }
});

module.exports = app;
