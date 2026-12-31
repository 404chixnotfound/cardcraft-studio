const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

function issueToken(user) {
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email };
}

// POST /api/auth/register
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
    if (await User.findOne({ email: normalisedEmail })) {
      return res.status(409).json({ message: 'An account with this email already exists. Try logging in.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: normalisedEmail, passwordHash });
    return res.status(201).json({ user: publicUser(user), token: issueToken(user) });
  } catch (err) {
    console.error('Register failed:', err);
    return res.status(500).json({ message: 'Could not create your account. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    // Same message either way, so we never reveal which emails exist.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    return res.json({ user: publicUser(user), token: issueToken(user) });
  } catch (err) {
    console.error('Login failed:', err);
    return res.status(500).json({ message: 'Could not log you in. Please try again.' });
  }
});

module.exports = router;
