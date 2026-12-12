const express = require('express');
const ReturnRequest = require('../models/ReturnRequest');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/authMiddleware');
const { validate, returnRequestSchema } = require('../middleware/validateMiddleware');

const router = express.Router();

// @desc   Submit return, exchange, or warranty claim for a delivered order
// @route  POST /api/returns
router.post('/', protect, validate(returnRequestSchema), async (req, res) => {
  try {
    const { orderId, requestType, reason } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this order' });
    }
    if (order.status !== 'Delivered') {
      return res.status(400).json({ message: 'Returns and warranty requests are available for delivered orders only' });
    }

    const existing = await ReturnRequest.findOne({
      order: order._id,
      status: { $nin: ['Rejected', 'Completed'] },
    });
    if (existing) {
      return res.status(400).json({ message: 'An active service/return request already exists for this order' });
    }

    const reqDoc = await ReturnRequest.create({
      user: req.user._id,
      order: order._id,
      requestType,
      reason,
      refundAmount: requestType === 'Return' ? order.totalPrice : 0,
    });

    res.status(201).json(reqDoc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get logged-in user's return/warranty requests
// @route  GET /api/returns/my
router.get('/my', protect, async (req, res) => {
  try {
    const requests = await ReturnRequest.find({ user: req.user._id })
      .populate('order', '_id totalPrice createdAt orderItems')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get all return/warranty requests (Admin)
// @route  GET /api/returns
router.get('/', protect, admin, async (req, res) => {
  try {
    const requests = await ReturnRequest.find({})
      .populate('user', 'name email')
      .populate('order', '_id totalPrice createdAt orderItems')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Update return/warranty status (Admin)
// @route  PUT /api/returns/:id
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const doc = await ReturnRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Request not found' });

    const { status, adminNote } = req.body;
    if (status) doc.status = status;
    if (adminNote !== undefined) doc.adminNote = adminNote;

    if (['Completed', 'Rejected'].includes(doc.status)) {
      doc.resolvedAt = new Date();
    }

    if (doc.status === 'Completed' && doc.requestType === 'Return' && !doc.stockRestored) {
      const order = await Order.findById(doc.order);
      if (order) {
        for (const item of order.orderItems) {
          if (item.variantId) {
            await Product.findOneAndUpdate(
              { _id: item.product, 'variants._id': item.variantId },
              { $inc: { 'variants.$.countInStock': item.quantity, countInStock: item.quantity } }
            );
          } else {
            await Product.findByIdAndUpdate(item.product, { $inc: { countInStock: item.quantity } });
          }
        }
        order.statusHistory.push({
          status: order.status,
          note: `Return completed · Refund of ₹${Number(doc.refundAmount).toLocaleString('en-IN')} processed`,
          changedAt: new Date(),
        });
        await order.save();
      }
      doc.stockRestored = true;
    }

    const updated = await doc.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
