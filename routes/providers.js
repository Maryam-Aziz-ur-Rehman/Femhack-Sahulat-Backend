const router = require('express').Router();
const Provider = require('../models/Provider');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');

// GET /api/providers  -> public: approved only. Admin: everything (for verification table).
router.get('/', optionalAuth, async (req, res) => {
  const q = req.user?.role === 'admin' ? {} : { verificationStatus: 'approved' };
  if (req.query.category) q.category = req.query.category;
  if (req.query.city) q.city = req.query.city;
  res.json(await Provider.find(q).sort({ rating: -1, createdAt: 1 }));
});

// PATCH /api/providers/me  -> provider edits their own public profile
router.patch('/me', auth, requireRole('provider'), async (req, res) => {
  const p = await Provider.findById(req.user.providerId);
  if (!p) return res.status(404).json({ message: 'Provider profile not found.' });
  const allowed = ['name', 'nameUr', 'category', 'specialty', 'specialtyUr', 'city', 'area', 'pricePkr', 'visitFeePkr', 'experienceYears', 'bio', 'bioUr', 'photoUrl', 'showcaseImageUrl', 'highlights', 'highlightsUr', 'cnicMasked'];
  for (const k of allowed) if (req.body[k] !== undefined) p[k] = req.body[k];
  await p.save();
  res.json(p);
});

// GET /api/providers/:id
router.get('/:id', optionalAuth, async (req, res) => {
  const p = await Provider.findById(req.params.id).catch(() => null);
  const canSee = p && (p.verificationStatus === 'approved' || req.user?.role === 'admin' || req.user?.providerId === String(p._id));
  if (!canSee) return res.status(404).json({ message: 'Provider not found.' });
  res.json(p);
});

module.exports = router;
