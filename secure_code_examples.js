/**
 * SECURE CODE EXAMPLES
 * This file contains secure, production-ready replacements for all vulnerable code
 */

// ============================================================================
// VULNERABILITY #1: CROSS-SITE SCRIPTING (XSS) - FRONTEND
// ============================================================================

// VULNERABLE CODE (DO NOT USE):
// const userInput = window.location.search.split('=')[1];
// document.body.innerHTML = `<h2>Welcome ${userInput}</h2>`;

// SECURE ALTERNATIVE #1: Using textContent for plain text (RECOMMENDED for simple text)
const xss_secure_v1 = () => {
  const userInput = new URLSearchParams(window.location.search).get('name');
  const welcomeElement = document.createElement('h2');
  welcomeElement.textContent = `Welcome ${userInput}`;
  document.body.appendChild(welcomeElement);
};

// SECURE ALTERNATIVE #2: Using DOMPurify for HTML content (if HTML formatting needed)
// First, add to HTML: <script src="https://cdn.jsdelivr.net/npm/dompurify@3.0.6/dist/purify.min.js"></script>
const xss_secure_v2 = () => {
  const userInput = new URLSearchParams(window.location.search).get('name');
  const sanitized = DOMPurify.sanitize(`<h2>Welcome ${userInput}</h2>`);
  document.body.innerHTML = sanitized;
};

// SECURE ALTERNATIVE #3: Using Template Literals safely with escaping
const xss_secure_v3 = () => {
  const userInput = new URLSearchParams(window.location.search).get('name');
  // Escape HTML special characters
  const escaped = userInput
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
  document.body.innerHTML = `<h2>Welcome ${escaped}</h2>`;
};

// SECURE ALTERNATIVE #4: Using React (if using React framework)
import React from 'react';
const WelcomeComponent = () => {
  const params = new URLSearchParams(window.location.search);
  const userInput = params.get('name');
  // React automatically escapes content in JSX
  return <h2>Welcome {userInput}</h2>;
};

// ============================================================================
// VULNERABILITY #2: SQL INJECTION - BACKEND
// ============================================================================

// VULNERABLE CODE (DO NOT USE):
// app.get('/user', (req, res) => {
//   const query = `SELECT * FROM users WHERE name = '${req.query.name}'`;
//   db.query(query, (err, result) => res.send(result));
// });

// SECURE ALTERNATIVE #1: Using parameterized queries with MySQL (RECOMMENDED)
const express = require('express');
const mysql = require('mysql2/promise');
const app = express();

app.get('/user', async (req, res) => {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    // Use parameterized query with placeholders
    const [rows] = await connection.execute(
      'SELECT * FROM users WHERE name = ?',
      [req.query.name]
    );

    connection.end();
    res.json(rows);
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// SECURE ALTERNATIVE #2: Using ORM (Sequelize) - RECOMMENDED for larger projects
const { Sequelize, DataTypes } = require('sequelize');
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    dialect: 'mysql'
  }
);

const User = sequelize.define('User', {
  name: DataTypes.STRING
});

app.get('/user', async (req, res) => {
  try {
    // ORM handles parameterization automatically
    const users = await User.findAll({
      where: { name: req.query.name }
    });
    res.json(users);
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// SECURE ALTERNATIVE #3: Using MongoDB with Mongoose (NoSQL alternative)
const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({ name: String });
const UserModel = mongoose.model('User', userSchema);

app.get('/user', async (req, res) => {
  try {
    // Mongoose handles query building safely
    const users = await UserModel.find({ name: req.query.name });
    res.json(users);
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// SECURE ALTERNATIVE #4: Input validation before query
const { query, validationResult } = require('express-validator');

app.get('/user',
  query('name').isLength({ min: 1, max: 50 }).trim().escape(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const connection = await mysql.createConnection(dbConfig);
      const [rows] = await connection.execute(
        'SELECT * FROM users WHERE name = ?',
        [req.query.name]
      );
      connection.end();
      res.json(rows);
    } catch (error) {
      console.error('Database error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// ============================================================================
// VULNERABILITY #3: HARDCODED SECRETS / EXPOSED API KEYS
// ============================================================================

// VULNERABLE CODE (DO NOT USE):
// const API_KEY = 'sk_live_51JZfEXAMPLESECRET';

// SECURE ALTERNATIVE #1: Using environment variables with dotenv (RECOMMENDED)
// 1. Install: npm install dotenv
// 2. Create .env file with: API_KEY=sk_live_51JZfEXAMPLESECRET
// 3. Add to .gitignore: .env
// 4. Load in code:

require('dotenv').config();
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error('API_KEY environment variable is not set');
}

// SECURE ALTERNATIVE #2: Using AWS Secrets Manager
const AWS = require('aws-sdk');
const secretsManager = new AWS.SecretsManager({ region: 'us-east-1' });

const getApiKey = async () => {
  try {
    const secret = await secretsManager.getSecretValue({
      SecretId: 'prod/api-key'
    }).promise();

    return secret.SecretString;
  } catch (error) {
    console.error('Failed to retrieve secret:', error);
    throw error;
  }
};

// Usage:
// const apiKey = await getApiKey();

// SECURE ALTERNATIVE #3: Using HashiCorp Vault
const vault = require('node-vault')({
  endpoint: process.env.VAULT_ADDR,
  token: process.env.VAULT_TOKEN
});

const getApiKeyFromVault = async () => {
  try {
    const secret = await vault.read('secret/api-key');
    return secret.data.data.API_KEY;
  } catch (error) {
    console.error('Failed to retrieve secret from Vault:', error);
    throw error;
  }
};

// SECURE ALTERNATIVE #4: Using Node.js built-in crypto (for sensitive operations)
const crypto = require('crypto');
const encryptedKey = Buffer.from(process.env.ENCRYPTED_API_KEY, 'hex');
const iv = Buffer.from(process.env.ENCRYPTION_IV, 'hex');
const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(process.env.ENCRYPTION_KEY), iv);

let decryptedKey = decipher.update(encryptedKey);
decryptedKey = Buffer.concat([decryptedKey, decipher.final()]);
const API_KEY_SECURE = decryptedKey.toString();

// SECURE ALTERNATIVE #5: Configuration validation
const schema = {
  API_KEY: {
    type: 'string',
    required: true,
    default: undefined,
    doc: 'Stripe API Key'
  },
  STRIPE_WEBHOOK_SECRET: {
    type: 'string',
    required: true,
    default: undefined,
    doc: 'Stripe Webhook Secret'
  }
};

const convict = require('convict');
const config = convict(schema);

// Load environment variables
config.load({
  API_KEY: process.env.API_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET
});

config.validate({ allowed: 'strict' });

// Export for use throughout application
module.exports = {
  xss_secure_v1,
  xss_secure_v2,
  xss_secure_v3,
  WelcomeComponent
};
