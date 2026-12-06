const router = require('express').Router();
const Provider = require('../models/Provider');
const { auth, requireRole } = require('../middleware/auth');

router.use(auth, requireRole('admin'));

// PATCH /api/admin/providers/:id/verify  body: { status: 'approved' | 'rejected' | 'pending' }
router.patch('/providers/:id/verify', async (req, res) => {
  const { status } = req.body || {};
  if (!['approved', 'rejected', 'pending'].includes(status)) return res.status(400).json({ message: 'Invalid status.' });
  const p = await Provider.findByIdAndUpdate(req.params.id, { verificationStatus: status, verified: status === 'approved' }, { new: true }).catch(() => null);
  if (!p) return res.status(404).json({ message: 'Provider not found.' });
  res.json(await Provider.find().sort({ rating: -1, createdAt: 1 }));
});

module.exports = router;
