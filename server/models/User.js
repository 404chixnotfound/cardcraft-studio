const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  // Only the bcrypt hash is stored — never the plain password.
  // Optional: Google-only accounts have no password.
  passwordHash: { type: String, default: '' },
  // Google sign-in identity (the `sub` claim), when linked.
  googleId: { type: String, default: '', index: true },
  avatar: { type: String, default: '' },
  // Email accounts must prove they own the address with a one-time
  // code before they can log in. Google accounts are born verified.
  // (Accounts created before verification existed have no field and
  // are treated as verified so nobody gets locked out.)
  emailVerified: { type: Boolean, default: function () { return !this.isNew; } },
  // One-time code state: only a salted hash is stored, with expiry
  // and an attempt counter so codes can't be brute-forced.
  otpHash: { type: String, default: '' },
  otpExpiresAt: { type: Date, default: null },
  otpAttempts: { type: Number, default: 0 },
  otpSentAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
}, { optimisticConcurrency: true });

module.exports = mongoose.model('User', userSchema);
