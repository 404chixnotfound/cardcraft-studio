const mongoose = require('mongoose');

const cardSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, default: 'Untitled Card', trim: true },
  templateId: {
    type: String,
    enum: ['swiss', 'tech', 'editorial', 'gradient', 'dark'],
    default: 'tech',
  },
  fields: {
    name: { type: String, default: '' },
    role: { type: String, default: '' },
    company: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    website: { type: String, default: '' },
    logoIcon: { type: String, default: 'sparkles' },
  },
  style: {
    fontFamily: { type: String, default: 'sans' },
    accentColor: { type: String, default: '#22d3ee' },
    borderRadiusRem: { type: Number, default: 1 },
    paddingRem: { type: Number, default: 1.5 },
    borderWidthPx: { type: Number, default: 2 },
    marginRem: { type: Number, default: 1.25 },
    boxSizing: { type: String, enum: ['border-box', 'content-box'], default: 'border-box' },
  },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Card', cardSchema);
