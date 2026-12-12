const express = require('express');
const crypto = require('crypto');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const getRazorpaySecret = () =>
  process.env.RAZORPAY_KEY_SECRET || process.env.JWT_SECRET || 'chronos_rzp_sandbox_secret';

const hasLiveRazorpay = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const signPayload = (orderId, paymentId) =>
  crypto
    .createHmac('sha256', getRazorpaySecret())
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

const verifySignature = (orderId, paymentId, signature) => {
  if (!orderId || !paymentId || !signature) return false;
  const expected = signPayload(orderId, paymentId);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

// @desc   Get payment gateway configuration (safe public key / mode)
// @route  GET /api/payments/config
router.get('/config', (req, res) => {
  res.json({
    provider: 'razorpay',
    mode: hasLiveRazorpay() ? 'live' : 'sandbox',
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_chronos_sandbox',
  });
});

// @desc   Create Razorpay order (or signed sandbox order) from authoritative DB totals
// @route  POST /api/payments/razorpay/order
router.post('/razorpay/order', protect, async (req, res) => {
  try {
    const { orderItems = [], deliveryOption, couponCode } = req.body;
    if (!Array.isArray(orderItems) || orderItems.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    const dbProducts = await Product.find({
      _id: { $in: orderItems.map((i) => i.product) },
    });
    const map = new Map(dbProducts.map((p) => [p._id.toString(), p]));

    let itemsPrice = 0;
    for (const item of orderItems) {
      const prod = map.get(String(item.product));
      if (!prod) return res.status(404).json({ message: 'Product not found' });
      const variant = item.variantId && prod.variants?.id(item.variantId);
      const unitPrice = variant ? variant.price : prod.price;
      itemsPrice += unitPrice * Math.max(1, Number(item.quantity) || 1);
    }

    const shippingPrice =
      deliveryOption === 'Express Concierge'
        ? itemsPrice >= 100000
          ? 0
          : 499
        : itemsPrice >= 10000
        ? 0
        : 299;

    let discountAmount = 0;
    if (couponCode && couponCode.trim()) {
      const coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase(), isActive: true });
      if (coupon && itemsPrice >= (coupon.minOrderAmount || 0)) {
        if (coupon.discountType === 'percent') {
          discountAmount = Math.round((itemsPrice * coupon.discountValue) / 100);
          if (coupon.maxDiscount > 0) discountAmount = Math.min(discountAmount, coupon.maxDiscount);
        } else {
          discountAmount = coupon.discountValue;
        }
        discountAmount = Math.min(discountAmount, itemsPrice);
      }
    }

    const totalPrice = Math.max(0, itemsPrice + shippingPrice - discountAmount);
    const amountPaise = Math.round(totalPrice * 100);

    if (hasLiveRazorpay()) {
      const authHeader = Buffer.from(
        `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
      ).toString('base64');

      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `chr_${Date.now()}`,
        }),
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        return res.status(502).json({ message: rzpData.error?.description || 'Razorpay order creation failed' });
      }
      return res.json({
        mode: 'live',
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency,
        totalPrice,
      });
    }

    const sandboxOrderId = `order_sbx_${Date.now().toString(36)}`;
    res.json({
      mode: 'sandbox',
      keyId: 'rzp_test_chronos_sandbox',
      orderId: sandboxOrderId,
      amount: amountPaise,
      currency: 'INR',
      totalPrice,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Authorize & sign sandbox test payment (for local dev when no live Razorpay keys)
// @route  POST /api/payments/razorpay/sandbox-authorize
router.post('/razorpay/sandbox-authorize', protect, (req, res) => {
  if (hasLiveRazorpay()) {
    return res.status(400).json({ message: 'Sandbox authorize is disabled when live Razorpay keys are configured' });
  }
  const { orderId } = req.body;
  if (!orderId || !String(orderId).startsWith('order_sbx_')) {
    return res.status(400).json({ message: 'Invalid sandbox order ID' });
  }
  const paymentId = `pay_sbx_${crypto.randomBytes(6).toString('hex')}`;
  const signature = signPayload(orderId, paymentId);

  res.json({
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  });
});

// @desc   Verify Razorpay HMAC-SHA256 signature
// @route  POST /api/payments/razorpay/verify
router.post('/razorpay/verify', protect, (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const valid = verifySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  if (!valid) {
    return res.status(400).json({ verified: false, message: 'Invalid payment signature' });
  }
  res.json({ verified: true, message: 'Payment signature cryptographically verified' });
});

// @desc   Razorpay webhook endpoint (verifies x-razorpay-signature)
// @route  POST /api/payments/razorpay/webhook
router.post('/razorpay/webhook', async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || getRazorpaySecret();
    const signature = req.headers['x-razorpay-signature'];
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (!signature || signature !== expected) {
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    if (req.body.event === 'payment.captured') {
      const entity = req.body.payload?.payment?.entity;
      if (entity?.order_id) {
        const order = await Order.findOne({ 'paymentResult.razorpayOrderId': entity.order_id });
        if (order && !order.isPaid) {
          order.isPaid = true;
          order.paidAt = new Date();
          order.paymentResult.razorpayPaymentId = entity.id;
          order.paymentResult.status = 'Captured';
          order.statusHistory.push({
            status: order.status,
            note: `Webhook confirmed payment ${entity.id}`,
            changedAt: new Date(),
          });
          await order.save();
        }
      }
    }
    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = { router, verifySignature };
