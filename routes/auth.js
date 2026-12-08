const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Provider = require('../models/Provider');
const { sign, auth } = require('../middleware/auth');

const CATS = ['cleaning', 'plumbing', 'electrical', 'ac', 'doctor', 'tutoring'];
// tiny in-memory brute-force guard for the owner login (per server instance)
const tries = new Map();
const blocked = (ip) => { const t = (tries.get(ip) || []).filter((x) => Date.now() - x < 15 * 60 * 1000); tries.set(ip, t); return t.length >= 5; };

const out = (u, exp) => ({ token: sign(u, exp), user: u.toJSON() });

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
    const category = CATS.includes(req.body.category) ? req.body.category : null;
    if (!category) { await user.deleteOne(); return res.status(400).json({ message: 'Please choose your service category.' }); }
    const p = await Provider.create({ userId: String(user._id), name: user.name, nameUr: user.name, city, category, specialty: String(req.body.specialty || '').trim().slice(0, 80) || 'Service Professional', verificationStatus: 'pending' });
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
  if (user.role === 'admin') return res.status(401).json({ message: 'Incorrect email or password.' }); // owner uses /auth/admin-login only
  if (role && role !== user.role)
    return res.status(403).json({ message: `This account is registered as ${user.role}. Select the ${user.role} role.` });
  res.json(out(user));
});

// POST /api/auth/admin-login  -> owner only. Needs ADMIN_EMAIL + ADMIN_PASSWORD (+ ADMIN_ACCESS_KEY if you set one) from backend .env
router.post('/admin-login', async (req, res) => {
  const ip = req.get('x-forwarded-for') || req.ip;
  if (blocked(ip)) return res.status(429).json({ message: 'Too many attempts. Try again in 15 minutes.' });
  const { email, password, accessKey } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase(), role: 'admin' }).select('+password');
  const ok = user && (await bcrypt.compare(password || '', user.password)) && (!process.env.ADMIN_ACCESS_KEY || accessKey === process.env.ADMIN_ACCESS_KEY);
  if (!ok) { tries.set(ip, [...(tries.get(ip) || []), Date.now()]); return res.status(401).json({ message: 'Access denied.' }); }
  res.json(out(user, process.env.ADMIN_JWT_EXPIRES_IN || '12h'));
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
