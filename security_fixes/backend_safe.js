// Example Express route using parameterized queries (mysql2) and input validation
const express = require('express');
const app = express();
const Joi = require('joi');
// using mysql2 promise interface as an example
const mysql = require('mysql2/promise');

// create a pool with least-privilege credentials
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'app_user',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'app'
});

const nameSchema = Joi.string().max(100).pattern(/^[\w \-\.]+$/).required();

app.get('/user', async (req, res) => {
  try {
    const { error, value } = nameSchema.validate(req.query.name);
    if (error) return res.status(400).json({ error: 'Invalid name parameter' });

    const [rows] = await pool.execute('SELECT id, name, email FROM users WHERE name = ?', [value]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = app;
