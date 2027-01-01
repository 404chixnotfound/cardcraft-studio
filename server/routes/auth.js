const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Card = require('../models/Card');
const verifyToken = require('../middleware/verifyToken');
const { sendOtpEmail } = require('../mailer');

const router = express.Router();
const googleClient = new OAuth2Client();

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_MS = 45 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function issueToken(user) {
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || '',
    emailVerified: user.emailVerified !== false,
    provider: user.googleId ? 'google' : 'email',
    hasPassword: Boolean(user.passwordHash),
    createdAt: user.createdAt,
  };
}

const hashOtp = (email, code) =>
  crypto.createHash('sha256').update(`${email}:${code}:${process.env.JWT_SECRET}`).digest('hex');

/** Generate, store (hashed) and email a fresh one-time code. */
async function sendOtp(user) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  user.otpHash = hashOtp(user.email, code);
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  user.otpAttempts = 0;
  user.otpSentAt = new Date();
  await user.save();
  await sendOtpEmail(user.email, code);
}

// POST /api/auth/register — creates an UNVERIFIED account and emails
// a one-time code. No token until the code is proven, so nobody can
// register (or log in as) an email address they don't own.
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    const normalisedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalisedEmail });
    if (existing && existing.emailVerified !== false) {
      return res.status(409).json({ message: 'An account with this email already exists. Try logging in.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = existing || new User({ email: normalisedEmail });
    user.name = name.trim();
    user.passwordHash = passwordHash;
    user.emailVerified = false;
    await user.save();
    await sendOtp(user);
    return res.status(201).json({ needsVerification: true, email: normalisedEmail });
  } catch (err) {
    console.error('Register failed:', err);
    return res.status(500).json({ message: 'Could not create your account. Please try again.' });
  }
});

// POST /api/auth/verify-otp — prove email ownership, get a token.
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, code } = req.body || {};
    if (!email?.trim() || !code?.trim()) {
      return res.status(400).json({ message: 'Email and code are required.' });
    }
    const normalisedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalisedEmail });
    if (!user || !user.otpHash) {
      return res.status(400).json({ message: 'No verification code is pending for this email.' });
    }
    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ message: 'That code has expired. Request a new one.' });
    }
    if (user.otpAttempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ message: 'Too many attempts. Request a new code.' });
    }
    const candidate = Buffer.from(hashOtp(normalisedEmail, code.trim()));
    const expected = Buffer.from(user.otpHash);
    if (candidate.length !== expected.length || !crypto.timingSafeEqual(candidate, expected)) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(401).json({ message: 'Incorrect code. Check your email and try again.' });
    }
    user.emailVerified = true;
    user.otpHash = '';
    user.otpExpiresAt = null;
    user.otpAttempts = 0;
    await user.save();
    return res.json({ user: publicUser(user), token: issueToken(user) });
  } catch (err) {
    console.error('Verify OTP failed:', err);
    return res.status(500).json({ message: 'Could not verify your email. Please try again.' });
  }
});

// POST /api/auth/resend-otp
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email?.trim()) return res.status(400).json({ message: 'Email is required.' });
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    // Always answer the same way, so this can't probe which emails exist.
    if (user && user.emailVerified === false) {
      if (user.otpSentAt && Date.now() - user.otpSentAt < OTP_RESEND_MS) {
        return res.status(429).json({ message: 'Please wait a few seconds before requesting another code.' });
      }
      await sendOtp(user);
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Resend OTP failed:', err);
    return res.status(500).json({ message: 'Could not send a new code. Please try again.' });
  }
});

// POST /api/auth/login — email + password, verified accounts only.
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    // Same message either way, so we never reveal which emails exist.
    if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.emailVerified === false) {
      await sendOtp(user);
      return res.status(403).json({
        message: 'Verify your email first — we just sent you a code.',
        needsVerification: true,
        email: user.email,
      });
    }
    return res.json({ user: publicUser(user), token: issueToken(user) });
  } catch (err) {
    console.error('Login failed:', err);
    return res.status(500).json({ message: 'Could not log you in. Please try again.' });
  }
});

// POST /api/auth/google — sign up / sign in directly with Google.
// The client sends the Google ID token; we verify it with Google
// (signature, audience, expiry) before trusting any of its claims.
router.post('/google', async (req, res) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(501).json({ message: 'Google sign-in is not configured yet.' });
    }
    const { credential } = req.body || {};
    if (!credential) return res.status(400).json({ message: 'Missing Google credential.' });

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({ message: 'Google could not verify this account.' });
    }
    const email = payload.email.toLowerCase();
    let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });
    if (!user) {
      user = new User({ email, name: payload.name || email.split('@')[0] });
    }
    if (user.googleId && user.googleId !== payload.sub) {
      return res.status(409).json({ message: 'This email is linked to another Google account.' });
    }
    // A pending email registration hasn't proven ownership. Never adopt
    // its credentials when the verified Google identity claims this address.
    if (user.emailVerified === false) {
      user.name = payload.name || email.split('@')[0];
      user.passwordHash = '';
      user.otpHash = '';
      user.otpAttempts = 0;
      user.otpExpiresAt = user.otpSentAt = null;
    }
    user.googleId = payload.sub;
    user.emailVerified = true;
    if (payload.picture) user.avatar = payload.picture;
    if (!user.name) user.name = payload.name || email.split('@')[0];
    await user.save();
    return res.json({ user: publicUser(user), token: issueToken(user) });
  } catch (err) {
    console.error('Google sign-in failed:', err);
    return res.status(401).json({ message: 'Google sign-in failed. Please try again.' });
  }
});

// GET /api/auth/me — current profile + card count.
router.get('/me', verifyToken, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ message: 'Account not found.' });
  const cardCount = await Card.countDocuments({ userId: user._id });
  return res.json({ user: { ...publicUser(user), cardCount } });
});

// PATCH /api/auth/profile — update display name.
router.patch('/profile', verifyToken, async (req, res) => {
  try {
    const { name } = req.body || {};
    if (!name?.trim() || name.trim().length < 2) {
      return res.status(400).json({ message: 'Enter your name.' });
    }
    const user = await User.findByIdAndUpdate(
      req.userId,
      { name: name.trim().slice(0, 80) },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    return res.json({ user: publicUser(user) });
  } catch (err) {
    console.error('Profile update failed:', err);
    return res.status(500).json({ message: 'Could not update your profile.' });
  }
});

// POST /api/auth/change-password — email accounts (or set one on a
// Google account so email login works too).
router.post('/change-password', verifyToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    if (user.passwordHash) {
      if (!currentPassword || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
      }
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    return res.json({ ok: true, user: publicUser(user) });
  } catch (err) {
    console.error('Change password failed:', err);
    return res.status(500).json({ message: 'Could not change your password.' });
  }
});

module.exports = router;
