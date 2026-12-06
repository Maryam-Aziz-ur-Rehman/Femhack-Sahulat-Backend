const mongoose = require('mongoose');
// Images stored in MongoDB (no Cloudinary needed). Keep files small (<= 2 MB).
const schema = new mongoose.Schema(
  { owner: String, contentType: String, data: Buffer },
  { timestamps: true }
);
module.exports = mongoose.models.Image || mongoose.model('Image', schema);
