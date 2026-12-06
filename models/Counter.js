const mongoose = require('mongoose');
// Atomic counter used for tracking numbers: SH-<year>-0001
const schema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });
module.exports = mongoose.models.Counter || mongoose.model('Counter', schema);
