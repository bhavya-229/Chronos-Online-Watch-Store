const mongoose = require('mongoose');

const returnRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    requestType: {
      type: String,
      enum: ['Return', 'Exchange', 'Warranty Service'],
      required: true,
    },
    reason: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Requested', 'Approved', 'Pickup Scheduled', 'Completed', 'Rejected'],
      default: 'Requested',
    },
    adminNote: { type: String, default: '', trim: true },
    refundAmount: { type: Number, default: 0 },
    stockRestored: { type: Boolean, default: false },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ReturnRequest', returnRequestSchema);
