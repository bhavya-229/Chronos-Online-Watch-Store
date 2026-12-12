const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    orderItems: [
      {
        name: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        image: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        variantId: { type: String, default: '' },
        variantLabel: { type: String, default: '' },
        sku: { type: String, default: '' },
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      },
    ],
    shippingAddress: {
      fullName: { type: String, default: '' },
      phone: { type: String, default: '' },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, default: '' },
      postalCode: { type: String, required: true },
      country: { type: String, required: true, default: 'India' },
    },
    paymentMethod: { type: String, required: true, default: 'Cash on Delivery' },
    paymentResult: {
      transactionId: { type: String, default: '' },
      razorpayOrderId: { type: String, default: '' },
      razorpayPaymentId: { type: String, default: '' },
      razorpaySignature: { type: String, default: '' },
      status: { type: String, default: 'Pending' },
      methodDetails: { type: String, default: '' },
    },
    deliveryOption: {
      type: String,
      enum: ['Standard Insured', 'Express Concierge'],
      default: 'Standard Insured',
    },
    giftNote: { type: String, default: '', trim: true },
    itemsPrice: { type: Number, required: true, default: 0.0 },
    shippingPrice: { type: Number, required: true, default: 0.0 },
    discountAmount: { type: Number, required: true, default: 0.0 },
    couponCode: { type: String, default: '' },
    totalPrice: { type: Number, required: true, default: 0.0 },
    isPaid: { type: Boolean, required: true, default: false },
    paidAt: { type: Date },
    isDelivered: { type: Boolean, required: true, default: false },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },
    trackingNumber: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Processing',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: () => [{ status: 'Processing', note: 'Order confirmed', changedAt: new Date() }],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
