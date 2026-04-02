const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'nestup_secret_key_2024';

/**
 * Middleware to authenticate any logged-in user.
 * Reads the Authorization: Bearer <token> header, verifies JWT,
 * and attaches req.user = { id, username, role }.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided. Please log in.' });
  }

  const token = authHeader.substring(7); // Remove "Bearer " prefix

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired. Please log in again.' });
    }
    return res.status(401).json({ error: 'Invalid token. Please log in.' });
  }
}

/**
 * Middleware to restrict access to admin users only.
 * Must be used after authenticate middleware.
 */
function adminOnly(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated.' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }

  next();
}

module.exports = { authenticate, adminOnly };
