const mongoose = require('mongoose');
const opts = require('./_json');

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, default: '', trim: true },
    city: { type: String, default: 'Lahore' },
    role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer' },
    providerId: { type: String, default: null },
  },
  { timestamps: true, ...opts }
);
schema.set('toJSON', {
  ...opts.toJSON,
  transform: (d, r) => { opts.toJSON.transform(d, r); delete r.password; return r; },
});

module.exports = mongoose.models.User || mongoose.model('User', schema);
