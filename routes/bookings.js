const router = require('express').Router();
const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const Counter = require('../models/Counter');
const { auth, requireRole } = require('../middleware/auth');
const { STEPS } = Booking;

const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const timeline = (target, existing = []) => {
  const idx = STEPS.indexOf(target);
  return STEPS.map((status, i) => {
    const prev = existing.find((s) => s.status === status);
    const completed = i <= idx;
    return { status, completed, timestamp: completed ? prev?.timestamp || now() : undefined };
  });
};
const listFor = (user) => {
  const q = user.role === 'customer' ? { customerId: String(user._id) } : user.role === 'provider' ? { providerId: user.providerId } : {};
  return Booking.find(q).sort({ createdAt: -1 });
};

// GET /api/bookings -> scoped to the signed-in role
router.get('/', auth, async (req, res) => res.json(await listFor(req.user)));

// POST /api/bookings (customer)
router.post('/', auth, requireRole('customer'), async (req, res) => {
  const { providerId, area, address, date, timeSlot, notes } = req.body || {};
  const p = await Provider.findById(providerId).catch(() => null);
  if (!p || p.verificationStatus !== 'approved') return res.status(404).json({ message: 'Provider is not available.' });
  if (!address || address.trim().length < 8 || !date) return res.status(400).json({ message: 'Address and date are required.' });

  const c = await Counter.findOneAndUpdate({ _id: `booking-${new Date().getFullYear()}` }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  const booking = await Booking.create({
    trackingNumber: `SH-${new Date().getFullYear()}-${String(c.seq).padStart(4, '0')}`,
    customerId: String(req.user._id), customerName: req.user.name, customerPhone: req.user.phone,
    providerId: String(p._id), providerName: p.name, providerCategory: p.category, serviceTitle: p.specialty,
    city: p.city, area: area || p.area, address: address.trim(), date, timeSlot, notes: notes || '',
    pricePkr: p.pricePkr + p.visitFeePkr, status: 'Requested', timeline: timeline('Requested'),
  });
  res.status(201).json(booking);
});

// PATCH /api/bookings/:id/status -> returns the refreshed list for the caller
router.patch('/:id/status', auth, async (req, res) => {
  const { status } = req.body || {};
  const b = await Booking.findById(req.params.id).catch(() => null);
  if (!b) return res.status(404).json({ message: 'Booking not found.' });
  const { role } = req.user;

  if (status === 'Cancelled') {
    const mine = role === 'admin' || (role === 'customer' && b.customerId === String(req.user._id));
    if (!mine) return res.status(403).json({ message: 'You cannot cancel this booking.' });
    if (!['Requested', 'Accepted'].includes(b.status)) return res.status(400).json({ message: 'Only Requested or Accepted bookings can be cancelled.' });
    b.status = 'Cancelled';
  } else if (status === 'Rejected') {
    const owner = role === 'admin' || (role === 'provider' && b.providerId === req.user.providerId);
    if (!owner) return res.status(403).json({ message: 'You cannot reject this booking.' });
    if (b.status !== 'Requested') return res.status(400).json({ message: 'Only new (Requested) bookings can be rejected.' });
    b.status = 'Rejected';
  } else {
    const owner = role === 'admin' || (role === 'provider' && b.providerId === req.user.providerId);
    if (!owner) return res.status(403).json({ message: 'You cannot update this booking.' });
    if (STEPS.indexOf(status) !== STEPS.indexOf(b.status) + 1)
      return res.status(400).json({ message: `Next step after "${b.status}" is "${STEPS[STEPS.indexOf(b.status) + 1] || 'none'}".` });
    b.status = status;
    b.timeline = timeline(status, b.timeline);
    if (status === 'Completed') await Provider.findByIdAndUpdate(b.providerId, { $inc: { completedJobs: 1 } });
  }
  await b.save();
  res.json(await listFor(req.user));
});

// POST /api/bookings/:id/review  { rating: 1-5, comment } -> customer rates a Completed booking once
router.post('/:id/review', auth, requireRole('customer'), async (req, res) => {
  const b = await Booking.findById(req.params.id).catch(() => null);
  if (!b || b.customerId !== String(req.user._id)) return res.status(404).json({ message: 'Booking not found.' });
  if (b.status !== 'Completed') return res.status(400).json({ message: 'You can rate only after the job is completed.' });
  if (b.rating) return res.status(409).json({ message: 'You have already rated this booking.' });
  const rating = Math.round(Number(req.body?.rating));
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
  const comment = String(req.body?.comment || '').trim().slice(0, 500);

  const p = await Provider.findById(b.providerId);
  if (p) {
    const total = p.reviewCount + 1;
    p.rating = Math.round(((p.rating * p.reviewCount + rating) / total) * 10) / 10;
    p.reviewCount = total;
    p.reviews.unshift({ authorName: req.user.name, authorArea: b.area, rating, date: new Date().toISOString().slice(0, 10), comment, commentUr: comment, serviceTitle: b.serviceTitle });
    await p.save();
  }
  b.rating = rating;
  b.ratingComment = comment;
  await b.save();
  res.json(await listFor(req.user));
});

module.exports = router;
