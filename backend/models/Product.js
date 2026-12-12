const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5, default: 5 },
    title: { type: String, trim: true, default: '' },
    comment: { type: String, required: true, trim: true },
    verifiedPurchase: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, default: '' },
    caseSize: { type: String, default: '' },
    strap: { type: String, default: '' },
    dialColor: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    countInStock: { type: Number, required: true, default: 0, min: 0 },
    image: { type: String, default: '' },
  },
  { _id: true }
);

const specificationsSchema = new mongoose.Schema(
  {
    movement: { type: String, default: 'Automatic' },
    caseDiameter: { type: String, default: '40 mm' },
    caseMaterial: { type: String, default: 'Stainless Steel' },
    strapMaterial: { type: String, default: 'Stainless Steel' },
    waterResistance: { type: String, default: '100m' },
    crystal: { type: String, default: 'Sapphire Crystal' },
    dialColor: { type: String, default: 'Black' },
    powerReserve: { type: String, default: '42 Hours' },
    warranty: { type: String, default: '2 Years International' },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, default: '' },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0 },
    description: { type: String, required: true },
    images: [{ type: String }],
    category: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    countInStock: { type: Number, required: true, default: 0, min: 0 },
    featured: { type: Boolean, default: false },
    specifications: { type: specificationsSchema, default: () => ({}) },
    variants: [variantSchema],
    rating: { type: Number, required: true, default: 0 },
    numReviews: { type: Number, required: true, default: 0 },
    reviews: [reviewSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
