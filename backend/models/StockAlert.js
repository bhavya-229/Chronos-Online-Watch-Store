const mongoose = require('mongoose');

const stockAlertSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    notified: { type: Boolean, default: false },
    notifiedAt: { type: Date },
  },
  { timestamps: true }
);

stockAlertSchema.index({ product: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('StockAlert', stockAlertSchema);
