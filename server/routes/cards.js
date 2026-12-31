const express = require('express');
const Card = require('../models/Card');
const verifyToken = require('../middleware/verifyToken');

const router = express.Router();

// Every card route requires a logged-in user, and every query is
// scoped to req.userId so users can only ever touch their own cards.
router.use(verifyToken);

function cardPayload(body = {}) {
  return {
    title: body.title,
    templateId: body.templateId,
    fields: body.fields,
    style: body.style,
    updatedAt: new Date(),
  };
}

// GET /api/cards — my saved cards, newest first
router.get('/', async (req, res) => {
  const cards = await Card.find({ userId: req.userId }).sort({ updatedAt: -1 });
  res.json({ cards });
});

// POST /api/cards — save a new design
router.post('/', async (req, res) => {
  try {
    const card = await Card.create({ userId: req.userId, ...cardPayload(req.body) });
    res.status(201).json({ card });
  } catch (err) {
    console.error('Create card failed:', err);
    res.status(400).json({ message: 'Could not save this card. Check the design and try again.' });
  }
});

// PUT /api/cards/:id — update one of my designs
router.put('/:id', async (req, res) => {
  try {
    const card = await Card.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      cardPayload(req.body),
      { new: true, runValidators: true }
    );
    if (!card) return res.status(404).json({ message: 'Card not found.' });
    return res.json({ card });
  } catch (err) {
    console.error('Update card failed:', err);
    return res.status(400).json({ message: 'Could not update this card.' });
  }
});

// DELETE /api/cards/:id
router.delete('/:id', async (req, res) => {
  const deleted = await Card.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!deleted) return res.status(404).json({ message: 'Card not found.' });
  return res.json({ message: 'Card deleted.' });
});

module.exports = router;
