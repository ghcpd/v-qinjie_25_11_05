// Example: protect against Insecure Direct Object References (IDOR)
// Ensure that the logged-in user can only access their own profile

const express = require('express');
const router = express.Router();

module.exports = function (db) {
  // This assumes you have authentication middleware that sets req.user.id
  router.get('/profile/:id', async (req, res, next) => {
    try {
      const profileId = parseInt(req.params.id, 10);
      if (isNaN(profileId)) return res.status(400).json({ error: 'Invalid profile id' });

      // Authorization check - user can only access their own resource
      if (!req.user || req.user.id !== profileId) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const sql = 'SELECT id, name, email FROM users WHERE id = ?';
      db.query(sql, [profileId], (err, results) => {
        if (err) return next(err);
        res.json(results[0] || null);
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
