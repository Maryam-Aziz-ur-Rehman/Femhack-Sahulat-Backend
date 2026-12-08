const mongoose = require('mongoose');
const opts = require('./_json');

const STEPS = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];

const step = new mongoose.Schema(
  { status: String, completed: Boolean, timestamp: String },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    trackingNumber: { type: String, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: String,
    customerPhone: String,
    providerId: { type: String, required: true, index: true },
    providerName: String,
    providerCategory: String,
    serviceTitle: String,
    city: String,
    area: String,
    address: { type: String, required: true },
    date: { type: String, required: true },
    timeSlot: { type: String, enum: ['9:00 AM', '11:00 AM', '2:00 PM', '5:00 PM'], required: true },
    notes: { type: String, default: '' },
    pricePkr: Number,
    status: { type: String, enum: [...STEPS, 'Cancelled', 'Rejected'], default: 'Requested' },
    timeline: [step],
    rating: { type: Number, min: 1, max: 5, default: null },
    ratingComment: { type: String, default: '' },
  },
  { timestamps: true, ...opts }
);
schema.set('toJSON', {
  ...opts.toJSON,
  transform: (d, r) => { opts.toJSON.transform(d, r); r.createdAt = d.createdAt; delete r.updatedAt; return r; },
});

module.exports = mongoose.models.Booking || mongoose.model('Booking', schema);
module.exports.STEPS = STEPS;
