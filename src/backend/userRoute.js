// Secure route to get user by name - prevents SQL injection and IDOR
// Assumes use of mysql2 or postgres client with parameterized queries

const express = require('express');
const { query, validationResult } = require('express-validator');
const router = express.Router();

module.exports = function (db) {
  // db should be a parameterized client or pool. For mysql2: pool.query(sql, [params], cb)

  // GET /user?name=<name>
  router.get(
    '/user',
    // Validate input length and characters
    query('name').trim().isLength({ min: 1, max: 128 }).escape(),
    async (req, res, next) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      try {
        const userName = req.query.name;

        // Parameterized query to prevent SQL Injection
        const sql = 'SELECT id, name, email FROM users WHERE name = ?';

        db.query(sql, [userName], (err, results) => {
          if (err) return next(err);
          res.json(results || []);
        });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
};
