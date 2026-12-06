// Usage: npm run seed   (safe to re-run; use `npm run seed -- --reset` to wipe first)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Provider = require('./models/Provider');
const Booking = require('./models/Booking');
const Counter = require('./models/Counter');
const providers = require('./data/providers.json');

(async () => {
  await connectDB();
  if (process.argv.includes('--reset')) await Promise.all([User.deleteMany(), Provider.deleteMany(), Booking.deleteMany(), Counter.deleteMany()]);

  if (!(await Provider.countDocuments())) {
    await Provider.insertMany(providers);
    console.log(`Inserted ${providers.length} providers`);
  }
  const first = await Provider.findOne({ verificationStatus: 'approved' }).sort({ createdAt: 1 });
  const hash = await bcrypt.hash('demo1234', 10);
  const demo = [
    { name: 'Bilal Ahmed', email: 'bilal@sahulat.pk', phone: '+92 300 4128934', role: 'customer', city: 'Lahore' },
    { name: 'Ustad Tariq Mehmood', email: 'tariq@sahulat.pk', phone: '+92 321 8451902', role: 'provider', city: 'Lahore', providerId: String(first._id) },
    { name: 'Ayesha Siddiqui', email: 'admin@sahulat.pk', phone: '+92 333 5510022', role: 'admin', city: 'Islamabad' },
  ];
  for (const d of demo) {
    const u = await User.findOneAndUpdate({ email: d.email }, { ...d, password: hash }, { upsert: true, new: true, setDefaultsOnInsert: true });
    if (d.role === 'provider') await Provider.findByIdAndUpdate(first._id, { userId: String(u._id) });
  }
  console.log('Demo logins (password: demo1234): bilal@sahulat.pk | tariq@sahulat.pk | admin@sahulat.pk');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
