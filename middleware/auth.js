const jwt = require('jsonwebtoken');
const User = require('../models/User');

const sign = (user, exp) =>
  jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { expiresIn: exp || process.env.JWT_EXPIRES_IN || '7d' });

async function load(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return null;
  try {
    const { id } = jwt.verify(h.slice(7), process.env.JWT_SECRET);
    return await User.findById(id);
  } catch {
    return null;
  }
}

// Requires a valid JWT.
const auth = async (req, res, next) => {
  const user = await load(req);
  if (!user) return res.status(401).json({ message: 'Please sign in again.' });
  req.user = user;
  next();
};

// Attaches req.user if a valid token exists, otherwise continues anonymously.
const optionalAuth = async (req, _res, next) => {
  req.user = await load(req);
  next();
};

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ message: 'You do not have access to this action.' });

module.exports = { sign, auth, optionalAuth, requireRole };
