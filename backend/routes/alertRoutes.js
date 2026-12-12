const express = require('express');
const StockAlert = require('../models/StockAlert');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/authMiddleware');
const { validate, stockAlertSchema } = require('../middleware/validateMiddleware');
const { sendBackInStockEmail } = require('../utils/mailer');

const router = express.Router();

const notifyRestockedSubscribers = async (product) => {
  if (!product || product.countInStock <= 0) return 0;
  const pending = await StockAlert.find({ product: product._id, notified: false });
  if (pending.length === 0) return 0;

  let count = 0;
  for (const alert of pending) {
    await sendBackInStockEmail(alert.email, product).catch(() => {});
    alert.notified = true;
    alert.notifiedAt = new Date();
    await alert.save();
    count += 1;
  }
  return count;
};

// @desc   Register for back-in-stock email alert
// @route  POST /api/alerts
router.post('/', validate(stockAlertSchema), async (req, res) => {
  try {
    const { productId, email } = req.body;
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Timepiece not found' });
    }
    if (product.countInStock > 0) {
      return res.status(400).json({ message: 'This timepiece is currently in stock and ready to order.' });
    }

    const alert = await StockAlert.findOneAndUpdate(
      { product: product._id, email: email.toLowerCase() },
      { $set: { notified: false, notifiedAt: undefined } },
      { upsert: true, new: true }
    );

    res.status(201).json({
      message: `We will notify ${alert.email} as soon as ${product.name} is back in stock.`,
      alert,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get all back-in-stock alert subscriptions (Admin)
// @route  GET /api/alerts
router.get('/', protect, admin, async (req, res) => {
  try {
    const alerts = await StockAlert.find({})
      .populate('product', 'name brand countInStock price')
      .sort({ createdAt: -1 });
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = { router, notifyRestockedSubscribers };
