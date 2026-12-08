require('dotenv').config();
if (!process.env.VERCEL) {
  require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
}
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();
const origins = (process.env.FRONTEND_URL || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json({ limit: '3mb' }));

// Connect to MongoDB (cached) before every API request.
app.use('/api', async (_req, res, next) => {
  try { await connectDB(); next(); } catch (e) { console.error(e.message); res.status(503).json({ message: 'Database unavailable. Check MONGODB_URI.' }); }
});

app.get('/', (_req, res) => res.json({ name: 'Sahulat API', ok: true }));
app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// tiny helper so async route errors reach the error handler (Express 4)
const wrap = (router) => {
  router.stack.forEach((l) => {
    if (l.route) l.route.stack.forEach((s) => { const fn = s.handle; if (fn.length < 4) s.handle = (rq, rs, nx) => Promise.resolve(fn(rq, rs, nx)).catch(nx); });
  });
  return router;
};
app.use('/api/auth', wrap(require('./routes/auth')));
app.use('/api/providers', wrap(require('./routes/providers')));
app.use('/api/bookings', wrap(require('./routes/bookings')));
app.use('/api/admin', wrap(require('./routes/admin')));
app.use('/api/track', wrap(require('./routes/track')));
app.use('/api', wrap(require('./routes/upload')));

app.use('/api', (_req, res) => res.status(404).json({ message: 'Route not found.' }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors)[0].message });
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Something went wrong on the server.' });
});

if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Sahulat API running on http://localhost:${port}`));
}
module.exports = app;
