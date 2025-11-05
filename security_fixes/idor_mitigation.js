// Example Express middleware to prevent simple IDOR by enforcing ownership checks
const express = require('express');
const app = express();

// Mock auth middleware that attaches user id to req.user
function mockAuth(req, res, next) {
  // In real app, verify JWT or session and set req.user = { id: '...' }
  req.user = { id: req.header('x-user-id') || null };
  next();
}

// Ownership check: resourceOwnerId should match authenticated user id
function ensureOwner(getResourceOwnerId) {
  return async function (req, res, next) {
    try {
      const ownerId = await getResourceOwnerId(req);
      if (!req.user || req.user.id !== ownerId) return res.status(403).json({ error: 'Forbidden' });
      next();
    } catch (err) {
      next(err);
    }
  };
}

app.use(mockAuth);

// Example secure route: fetch invoice only if owner matches
app.get('/invoice/:id', ensureOwner(async (req) => {
  const invoiceId = req.params.id;
  // lookup owner id from DB (mocked here). Replace with real DB lookup.
  const ownerId = invoiceId === '1' ? 'alice' : 'bob';
  return ownerId;
}), (req, res) => {
  res.json({ invoiceId: req.params.id, owner: req.user.id, amount: 100 });
});

module.exports = app;
