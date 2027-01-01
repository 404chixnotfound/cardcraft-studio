require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const authRoutes = require('./routes/auth');
const cardRoutes = require('./routes/cards');

const app = express();
const PORT = process.env.PORT || 5000;

// CLIENT_ORIGIN may list several origins, comma-separated, e.g.
// "https://cardcraft.vercel.app,http://localhost:5173" — handy while
// the production frontend and local dev both talk to the same API.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set('trust proxy', 1); // behind Render/Vercel-style proxies in production
app.use(cors({
  origin(origin, callback) {
    // Allow non-browser clients (no Origin header) and listed origins.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`Origin ${origin} is not allowed by CORS.`));
  },
}));
app.use(express.json({ limit: '3mb' })); // room for a logo, project photo and background

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'cardcraft-studio-server',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'not connected',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/cards', cardRoutes);
app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));

async function start() {
  if (!process.env.MONGO_URI) {
    console.error('Missing MONGO_URI. Copy server/.env.example to server/.env and fill it in.');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error('Missing JWT_SECRET. Copy server/.env.example to server/.env and fill it in.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB.');

  app.listen(PORT, () => {
    console.log(`CardCraft API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  console.error('Is MongoDB running, and is MONGO_URI in server/.env correct?');
  process.exit(1);
});
