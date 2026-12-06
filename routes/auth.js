const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Provider = require('../models/Provider');
const { sign, auth } = require('../middleware/auth');

const out = (u) => ({ token: sign(u), user: u.toJSON() });

// POST /api/auth/register  (customer or provider; admins are created by seed only)
router.post('/register', async (req, res) => {
  const { name, email, password, phone = '', city = 'Lahore', role = 'customer' } = req.body || {};
  if (!name?.trim() || !email?.includes('@') || !password || password.length < 6)
    return res.status(400).json({ message: 'Name, a valid email and a password of 6+ characters are required.' });
  if (!['customer', 'provider'].includes(role))
    return res.status(403).json({ message: 'Admin accounts cannot be created from the app.' });
  if (await User.findOne({ email: email.toLowerCase() }))
    return res.status(409).json({ message: 'An account with this email already exists.' });

  const user = await User.create({ name, email, phone, city, role, password: await bcrypt.hash(password, 10) });
  if (role === 'provider') {
    const p = await Provider.create({ userId: String(user._id), name: user.name, nameUr: user.name, city, verificationStatus: 'pending', category: req.body.category || 'plumbing' });
    user.providerId = String(p._id);
    await user.save();
  }
  res.status(201).json(out(user));
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password, role } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password || '', user.password)))
    return res.status(401).json({ message: 'Incorrect email or password.' });
  if (role && role !== user.role)
    return res.status(403).json({ message: `This account is registered as ${user.role}. Select the ${user.role} role.` });
  res.json(out(user));
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => res.json({ user: req.user.toJSON() }));

// PATCH /api/auth/profile
router.patch('/profile', auth, async (req, res) => {
  for (const k of ['name', 'phone', 'city']) if (typeof req.body[k] === 'string') req.user[k] = req.body[k].trim();
  await req.user.save();
  res.json({ user: req.user.toJSON() });
});

module.exports = router;
