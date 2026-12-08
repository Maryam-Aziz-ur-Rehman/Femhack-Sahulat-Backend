const mongoose = require('mongoose');

// Cache the connection on `global` so serverless invocations reuse it.
let cached = global._mongoose;
if (!cached) cached = global._mongoose = { conn: null, promise: null };

// Creates/updates the single owner (admin) account from .env and removes any other admin.
async function ensureAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) { console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set: admin login disabled.'); return; }
  const bcrypt = require('bcryptjs');
  const User = require('../models/User');
  const email = ADMIN_EMAIL.toLowerCase().trim();
  await User.deleteMany({ role: 'admin', email: { $ne: email } });
  const u = await User.findOne({ email }).select('+password');
  if (u && u.role === 'admin' && (await bcrypt.compare(ADMIN_PASSWORD, u.password))) return;
  await User.findOneAndUpdate({ email }, { name: ADMIN_NAME || 'Owner', email, role: 'admin', city: 'Karachi', password: await bcrypt.hash(ADMIN_PASSWORD, 12) }, { upsert: true, setDefaultsOnInsert: true });
}

module.exports = async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(process.env.MONGODB_URI, { bufferCommands: false, serverSelectionTimeoutMS: 8000 })
      .then((m) => m);
  }
  try {
    cached.conn = await cached.promise;
    if (!cached.adminReady) { await ensureAdmin(); cached.adminReady = true; }
  } catch (e) {
    cached.promise = null;
    throw e;
  }
  return cached.conn;
};
