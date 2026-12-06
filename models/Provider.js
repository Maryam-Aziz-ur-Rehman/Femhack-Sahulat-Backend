const mongoose = require('mongoose');
const opts = require('./_json');

const review = new mongoose.Schema(
  { authorName: String, authorArea: String, rating: { type: Number, min: 1, max: 5 }, date: String, comment: String, commentUr: String, serviceTitle: String },
  opts
);

const schema = new mongoose.Schema(
  {
    userId: { type: String, default: null },
    name: { type: String, required: true },
    nameUr: { type: String, default: '' },
    category: { type: String, enum: ['cleaning', 'plumbing', 'electrical', 'ac', 'doctor', 'tutoring'], required: true },
    specialty: { type: String, default: 'General Service Professional' },
    specialtyUr: { type: String, default: '' },
    city: { type: String, default: 'Lahore' },
    area: { type: String, default: '' },
    pricePkr: { type: Number, default: 1000, min: 0 },
    visitFeePkr: { type: Number, default: 300, min: 0 },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    completedJobs: { type: Number, default: 0 },
    experienceYears: { type: Number, default: 1 },
    verified: { type: Boolean, default: false },
    verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    cnicMasked: { type: String, default: '' },
    photoUrl: { type: String, default: '' },
    showcaseImageUrl: { type: String, default: '' },
    bio: { type: String, default: '' },
    bioUr: { type: String, default: '' },
    highlights: { type: [String], default: [] },
    highlightsUr: { type: [String], default: [] },
    reviews: { type: [review], default: [] },
  },
  { timestamps: true, ...opts }
);

module.exports = mongoose.models.Provider || mongoose.model('Provider', schema);
