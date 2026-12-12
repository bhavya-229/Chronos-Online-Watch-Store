const express = require('express');
const router = express.Router();
const Subscriber = require('../models/Subscriber');
const { protect, admin } = require('../middleware/authMiddleware');

// @desc   Subscribe to newsletter
// @route  POST /api/subscribers
router.post('/', async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    const existing = await Subscriber.findOne({ email });
    if (existing) {
      return res.status(200).json({ message: 'You are already part of the Chronos Collector Circle!' });
    }
    await Subscriber.create({ email });
    res.status(201).json({ message: 'Welcome to Chronos! Use WELCOME500 for ₹500 off your first order.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   List subscribers (Admin)
// @route  GET /api/subscribers
router.get('/', protect, admin, async (req, res) => {
  try {
    const subs = await Subscriber.find({}).sort({ createdAt: -1 });
    res.json(subs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
