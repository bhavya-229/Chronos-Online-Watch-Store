const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const { protect, admin } = require('../middleware/authMiddleware');
const { verifySignature } = require('./paymentRoutes');
const { sendOrderConfirmationEmail } = require('../utils/mailer');

const calculateShipping = (itemsPrice, deliveryOption) => {
  if (deliveryOption === 'Express Concierge') {
    return itemsPrice >= 100000 ? 0 : 499;
  }
  return itemsPrice >= 10000 ? 0 : 299;
};

const computeCouponDiscount = (coupon, itemsPrice) => {
  if (!coupon || !coupon.isActive) return 0;
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return 0;
  if (itemsPrice < (coupon.minOrderAmount || 0)) return 0;

  let discount = 0;
  if (coupon.discountType === 'percent') {
    discount = Math.round((itemsPrice * coupon.discountValue) / 100);
    if (coupon.maxDiscount && coupon.maxDiscount > 0) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = coupon.discountValue;
  }
  return Math.min(discount, itemsPrice);
};

// @desc   Admin analytics overview & stats
// @route  GET /api/orders/stats
router.get('/stats', protect, admin, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      orderTotals,
      statusBreakdown,
      revenueTrend,
      categoryBreakdown,
      totalCustomers,
      totalProducts,
      lowStockProducts,
      recentOrders,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalPrice' },
            activeOrderCount: { $sum: 1 },
            avgOrderValue: { $avg: '$totalPrice' },
          },
        },
      ]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo }, status: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$totalPrice' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $unwind: '$orderItems' },
        {
          $lookup: {
            from: 'products',
            localField: 'orderItems.product',
            foreignField: '_id',
            as: 'productDoc',
          },
        },
        { $unwind: { path: '$productDoc', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$productDoc.category', 'Other'] },
            revenue: { $sum: { $multiply: ['$orderItems.price', '$orderItems.quantity'] } },
            units: { $sum: '$orderItems.quantity' },
          },
        },
        { $project: { _id: 0, category: '$_id', revenue: 1, units: 1 } },
        { $sort: { revenue: -1 } },
      ]),
      User.countDocuments({ role: 'user' }),
      Product.countDocuments(),
      Product.find({ countInStock: { $lte: 3 } })
        .select('name brand category price countInStock images')
        .sort({ countInStock: 1 })
        .limit(8),
      Order.find({}).populate('user', 'name email').sort({ createdAt: -1 }).limit(6),
    ]);

    const statusMap = {};
    statusBreakdown.forEach((s) => {
      statusMap[s._id] = s.count;
    });

    const summary = orderTotals[0] || { totalRevenue: 0, activeOrderCount: 0, avgOrderValue: 0 };

    res.json({
      totalRevenue: Math.round(summary.totalRevenue || 0),
      avgOrderValue: Math.round(summary.avgOrderValue || 0),
      totalOrders: Object.values(statusMap).reduce((a, b) => a + b, 0),
      deliveredOrders: statusMap.Delivered || 0,
      processingOrders: (statusMap.Processing || 0) + (statusMap.Pending || 0),
      shippedOrders: statusMap.Shipped || 0,
      cancelledOrders: statusMap.Cancelled || 0,
      totalCustomers,
      totalProducts,
      lowStockProducts,
      revenueTrend,
      categoryBreakdown,
      recentOrders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Create new order with server-side price, variant, coupon, stock & Razorpay verification
// @route  POST /api/orders
router.post('/', protect, async (req, res) => {
  const {
    orderItems,
    shippingAddress,
    paymentMethod,
    deliveryOption,
    giftNote,
    couponCode,
    paymentDetails,
    razorpayPayment,
  } = req.body;

  if (!orderItems || !Array.isArray(orderItems) || orderItems.length === 0) {
    return res.status(400).json({ message: 'No order items provided' });
  }

  try {
    const productIds = orderItems.map((i) => i.product);
    const dbProducts = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

    const verifiedItems = [];
    let itemsPrice = 0;

    for (const item of orderItems) {
      const dbProd = productMap.get(String(item.product));
      if (!dbProd) {
        return res.status(404).json({ message: `Product not found: ${item.name || item.product}` });
      }
      const qty = Math.max(1, Number(item.quantity) || 1);

      const variant = item.variantId && dbProd.variants?.id(item.variantId);
      const availableStock = variant ? variant.countInStock : dbProd.countInStock;
      const unitPrice = variant ? variant.price : dbProd.price;

      if (availableStock < qty) {
        return res.status(400).json({
          message: `Insufficient stock for ${dbProd.name}${variant ? ` (${variant.label})` : ''}. Only ${availableStock} left.`,
        });
      }

      verifiedItems.push({
        name: dbProd.name,
        quantity: qty,
        image: variant?.image || dbProd.images?.[0] || item.image || '/watch-img/Omega Speedmaster Professional.jpg',
        price: unitPrice,
        variantId: variant ? String(variant._id) : '',
        variantLabel: variant ? variant.label : item.variantLabel || '',
        sku: variant?.sku || dbProd.sku || '',
        product: dbProd._id,
      });
      itemsPrice += unitPrice * qty;
    }

    const chosenDelivery = deliveryOption === 'Express Concierge' ? 'Express Concierge' : 'Standard Insured';
    const shippingPrice = calculateShipping(itemsPrice, chosenDelivery);

    let discountAmount = 0;
    let appliedCoupon = '';
    if (couponCode && couponCode.trim()) {
      const coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase() });
      if (!coupon || !coupon.isActive) {
        return res.status(400).json({ message: 'Invalid or inactive promo code' });
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
        return res.status(400).json({ message: 'Promo code has expired' });
      }
      if (itemsPrice < coupon.minOrderAmount) {
        return res.status(400).json({
          message: `Minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for ${coupon.code}`,
        });
      }
      discountAmount = computeCouponDiscount(coupon, itemsPrice);
      appliedCoupon = coupon.code;
      coupon.usageCount += 1;
      await coupon.save();
    }

    const totalPrice = Math.max(0, itemsPrice + shippingPrice - discountAmount);
    const method = paymentMethod || 'Cash on Delivery';

    let isPaid = false;
    let paymentResult = {
      transactionId: '',
      status: 'Pending',
      methodDetails: paymentDetails || '',
    };

    if (razorpayPayment?.razorpay_payment_id) {
      const validSig = verifySignature(
        razorpayPayment.razorpay_order_id,
        razorpayPayment.razorpay_payment_id,
        razorpayPayment.razorpay_signature
      );
      if (!validSig) {
        return res.status(400).json({ message: 'Payment signature verification failed' });
      }
      isPaid = true;
      paymentResult = {
        transactionId: razorpayPayment.razorpay_payment_id,
        razorpayOrderId: razorpayPayment.razorpay_order_id,
        razorpayPaymentId: razorpayPayment.razorpay_payment_id,
        razorpaySignature: razorpayPayment.razorpay_signature,
        status: 'Verified',
        methodDetails: paymentDetails || method,
      };
    } else if (method !== 'Cash on Delivery') {
      isPaid = true;
      paymentResult = {
        transactionId: `CHR-${Date.now().toString(36).toUpperCase()}`,
        status: 'Completed',
        methodDetails: paymentDetails || method,
      };
    }

    // Atomically decrement stock (variant & product level)
    const decremented = [];
    for (const item of verifiedItems) {
      let updated;
      if (item.variantId) {
        updated = await Product.findOneAndUpdate(
          {
            _id: item.product,
            variants: { $elemMatch: { _id: item.variantId, countInStock: { $gte: item.quantity } } },
          },
          {
            $inc: {
              'variants.$.countInStock': -item.quantity,
              countInStock: -item.quantity,
            },
          },
          { new: true }
        );
      } else {
        updated = await Product.findOneAndUpdate(
          { _id: item.product, countInStock: { $gte: item.quantity } },
          { $inc: { countInStock: -item.quantity } },
          { new: true }
        );
      }

      if (!updated) {
        for (const prev of decremented) {
          if (prev.variantId) {
            await Product.findOneAndUpdate(
              { _id: prev.product, 'variants._id': prev.variantId },
              { $inc: { 'variants.$.countInStock': prev.quantity, countInStock: prev.quantity } }
            );
          } else {
            await Product.findByIdAndUpdate(prev.product, { $inc: { countInStock: prev.quantity } });
          }
        }
        return res.status(400).json({ message: `${item.name} just went out of stock.` });
      }
      decremented.push(item);
    }

    const order = new Order({
      orderItems: verifiedItems,
      user: req.user._id,
      shippingAddress: {
        fullName: shippingAddress.fullName || req.user.name,
        phone: shippingAddress.phone || req.user.phone || '',
        address: shippingAddress.address,
        city: shippingAddress.city,
        state: shippingAddress.state || '',
        postalCode: shippingAddress.postalCode,
        country: shippingAddress.country || 'India',
      },
      paymentMethod: method,
      paymentResult,
      deliveryOption: chosenDelivery,
      giftNote: giftNote || '',
      itemsPrice,
      shippingPrice,
      discountAmount,
      couponCode: appliedCoupon,
      totalPrice,
      isPaid,
      paidAt: isPaid ? new Date() : undefined,
      status: 'Processing',
      statusHistory: [
        {
          status: 'Processing',
          note: isPaid
            ? `Payment verified (${paymentResult.transactionId}) · Queued for 14-point inspection`
            : 'Order placed (Cash on Delivery) · Queued for 14-point inspection',
          changedAt: new Date(),
        },
      ],
    });

    const createdOrder = await order.save();
    sendOrderConfirmationEmail(req.user, createdOrder).catch(() => {});

    res.status(201).json(createdOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get logged-in user's orders
// @route  GET /api/orders/myorders
router.get('/myorders', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get all orders (Admin)
// @route  GET /api/orders
router.get('/', protect, admin, async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    const orders = await Order.find(filter)
      .populate('user', 'id name email')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get order by ID
// @route  GET /api/orders/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email');
    if (order && (order.user._id.toString() === req.user._id.toString() || req.user.role === 'admin')) {
      res.json(order);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const restoreOrderStock = async (order) => {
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
};

// @desc   Cancel own order (if Pending or Processing)
// @route  PUT /api/orders/:id/cancel
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to cancel this order' });
    }
    if (!['Pending', 'Processing'].includes(order.status)) {
      return res.status(400).json({ message: `Cannot cancel order in ${order.status} status` });
    }

    order.status = 'Cancelled';
    order.cancelledAt = new Date();
    order.statusHistory.push({
      status: 'Cancelled',
      note: 'Order cancelled by customer; inventory restored',
      changedAt: new Date(),
    });
    await order.save();
    await restoreOrderStock(order);

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Update order status / tracking / payment (Admin)
// @route  PUT /api/orders/:id/status
router.put('/:id/status', protect, admin, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const previousStatus = order.status;
    const nextStatus = req.body.status || order.status;
    order.status = nextStatus;

    if (req.body.trackingNumber !== undefined) {
      order.trackingNumber = req.body.trackingNumber;
    }

    if (req.body.isPaid !== undefined) {
      order.isPaid = Boolean(req.body.isPaid);
      order.paidAt = order.isPaid ? order.paidAt || new Date() : undefined;
    }

    if (nextStatus === 'Delivered' && previousStatus !== 'Delivered') {
      order.isDelivered = true;
      order.deliveredAt = new Date();
      if (!order.isPaid) {
        order.isPaid = true;
        order.paidAt = new Date();
      }
    }

    if (nextStatus === 'Cancelled' && previousStatus !== 'Cancelled') {
      order.cancelledAt = new Date();
      await restoreOrderStock(order);
    }

    if (nextStatus !== previousStatus) {
      order.statusHistory.push({
        status: nextStatus,
        note:
          req.body.note ||
          (nextStatus === 'Shipped' && order.trackingNumber
            ? `Dispatched via insured courier (Tracking: ${order.trackingNumber})`
            : `Status updated to ${nextStatus}`),
        changedAt: new Date(),
      });
    }

    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Delete an order (Admin)
// @route  DELETE /api/orders/:id
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (order) {
      await order.deleteOne();
      res.json({ message: 'Order removed' });
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
