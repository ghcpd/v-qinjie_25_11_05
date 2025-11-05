// secure_backend.js
// Secure Express backend example: parameterized queries, input validation, Helmet, HTTPS redirects

const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mysql = require('mysql2/promise');
const Joi = require('joi'); // small validation library

// Create pool using environment variables (never store credentials in code)
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const app = express();
app.use(express.json());

// Security headers
app.use(helmet());

// Rate limiting to reduce brute force / abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP
});
app.use(limiter);

// Enforce HTTPS (trust proxy if behind a load balancer)
app.enable('trust proxy');
app.use((req, res, next) => {
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    return next();
  }
  res.redirect(`https://${req.headers.host}${req.url}`);
});

// Input validation schema
const userQuerySchema = Joi.object({
  name: Joi.string().min(1).max(100).alphanum().optional()
});

// Example: search users safely using a parameterized query
app.get('/user', async (req, res) => {
  try {
    const { error, value } = userQuerySchema.validate(req.query);
    if (error) return res.status(400).json({ message: 'Invalid input' });

    // Parameterized query avoids SQL injection
    const [rows] = await pool.execute('SELECT id, name, email FROM users WHERE name = ?', [value.name || '']);
    res.json(rows);
  } catch (err) {
    // Do not leak internal errors to clients
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Mitigate IDOR: verify the requesting user can access the resource
// (Assumes authentication middleware sets req.user)
app.get('/profile/:id', async (req, res) => {
  try {
    const requestedId = Number(req.params.id);
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // Allow access only if user owns the profile or has a role that allows it
    if (req.user.id !== requestedId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const [rows] = await pool.execute('SELECT id, name, email FROM users WHERE id = ?', [requestedId]);
    res.json(rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = app;