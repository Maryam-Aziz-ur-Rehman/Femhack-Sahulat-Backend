const router = require('express').Router();
const Booking = require('../models/Booking');

// GET /api/track/:trackingNumber  -> PUBLIC, limited fields only (no phone, no address, no customer)
router.get('/:no', async (req, res) => {
  const b = await Booking.findOne({ trackingNumber: req.params.no.trim().toUpperCase() });
  if (!b) return res.status(404).json({ message: 'No booking found with this tracking number.' });
  res.json({
    trackingNumber: b.trackingNumber, serviceTitle: b.serviceTitle, category: b.providerCategory,
    status: b.status, providerName: b.providerName, city: b.city, scheduledDate: b.date, timeSlot: b.timeSlot,
    timeline: b.timeline,
  });
});

module.exports = router;
