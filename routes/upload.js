const router = require('express').Router();
const Image = require('../models/Image');
const { auth } = require('../middleware/auth');

const MAX_BYTES = 2 * 1024 * 1024; // keep under Vercel's 4.5 MB body limit

// POST /api/upload  body: { data: "data:image/jpeg;base64,...." }  -> { url }
router.post('/upload', auth, async (req, res) => {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(req.body?.data || '');
  if (!m) return res.status(400).json({ message: 'Send a JPG, PNG or WebP image as a base64 data URL.' });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > MAX_BYTES) return res.status(413).json({ message: 'Image is larger than 2 MB.' });
  const img = await Image.create({ owner: String(req.user._id), contentType: m[1], data: buf });
  const proto = req.get('x-forwarded-proto') || req.protocol;
  res.status(201).json({ url: `${proto}://${req.get('host')}/api/images/${img._id}` });
});

// GET /api/images/:id  -> public, cached
router.get('/images/:id', async (req, res) => {
  const img = await Image.findById(req.params.id).catch(() => null);
  if (!img) return res.status(404).end();
  res.set('Content-Type', img.contentType).set('Cache-Control', 'public, max-age=31536000, immutable').send(img.data);
});

module.exports = router;
