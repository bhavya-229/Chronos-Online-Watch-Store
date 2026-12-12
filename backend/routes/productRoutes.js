const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Order = require('../models/Order');
const { protect, admin } = require('../middleware/authMiddleware');
const { notifyRestockedSubscribers } = require('./alertRoutes');

// @desc   Watch Finder Concierge Quiz recommendations
// @route  GET /api/products/finder
router.get('/finder', async (req, res) => {
  try {
    const { occasion = '', movement = '', budget = '', wristSize = 'medium' } = req.query;

    const allProducts = await Product.find({ countInStock: { $gt: 0 } });

    const budgetBounds = {
      entry: [0, 35000],
      mid: [35000, 250000],
      luxury: [250000, 900000],
      grail: [900000, 99999999],
    };
    const [minB, maxB] = budgetBounds[budget] || [0, 99999999];

    const wristTarget = {
      small: { min: 24, max: 39 },
      medium: { min: 38, max: 42 },
      large: { min: 41, max: 52 },
    }[wristSize] || { min: 38, max: 42 };

    const scored = allProducts.map((p) => {
      let score = 0;
      const reasons = [];

      // Budget fit
      if (p.price >= minB && p.price <= maxB) {
        score += 40;
        reasons.push('Matches your target budget');
      } else if (p.price <= maxB * 1.25 && p.price >= minB * 0.75) {
        score += 15;
      }

      // Movement match
      const prodMov = (p.specifications?.movement || '').toLowerCase();
      if (movement && movement !== 'any') {
        if (prodMov.includes(movement.toLowerCase())) {
          score += 28;
          reasons.push(`${p.specifications?.movement} movement`);
        }
      } else {
        score += 10;
      }

      // Occasion match
      const cat = p.category.toLowerCase();
      const desc = `${p.name} ${p.description}`.toLowerCase();
      if (occasion === 'formal' && (cat === 'luxury' || desc.includes('dress') || desc.includes('tank') || desc.includes('gold'))) {
        score += 22;
        reasons.push('Refined dress-watch silhouette');
      } else if (occasion === 'sport' && (cat === 'smart' || desc.includes('diver') || desc.includes('chronograph') || desc.includes('300m') || desc.includes('200m'))) {
        score += 22;
        reasons.push('Built for active & dive endurance');
      } else if (occasion === 'everyday' && (cat === 'mechanical' || cat === 'for him' || cat === 'for her')) {
        score += 22;
        reasons.push('Versatile daily wear');
      } else if (occasion === 'gift' && (p.featured || p.rating >= 4.7)) {
        score += 22;
        reasons.push('Collector-favorite gift choice');
      }

      // Wrist diameter fit
      const diamMatch = (p.specifications?.caseDiameter || '40').match(/(\d+(?:\.\d+)?)/);
      const mm = diamMatch ? parseFloat(diamMatch[1]) : 40;
      if (mm >= wristTarget.min && mm <= wristTarget.max) {
        score += 18;
        reasons.push(`Ideal ${mm}mm proportion for your wrist`);
      }

      score += p.rating * 2;
      return { product: p, score, reasons };
    });

    scored.sort((a, b) => b.score - a.score);
    const recommendations = scored.slice(0, 4).map((item) => ({
      ...item.product.toObject(),
      matchScore: Math.min(99, Math.round(item.score)),
      matchReasons: item.reasons.length > 0 ? item.reasons : ['Highly rated Chronos timepiece'],
    }));

    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get filter facets (categories, brands, movements, price bounds)
// @route  GET /api/products/filters
router.get('/filters', async (req, res) => {
  try {
    const [categories, brands, movements, priceStats] = await Promise.all([
      Product.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $project: { _id: 0, name: '$_id', count: 1 } },
        { $sort: { name: 1 } },
      ]),
      Product.aggregate([
        { $group: { _id: '$brand', count: { $sum: 1 } } },
        { $project: { _id: 0, name: '$_id', count: 1 } },
        { $sort: { name: 1 } },
      ]),
      Product.aggregate([
        { $match: { 'specifications.movement': { $exists: true, $ne: '' } } },
        { $group: { _id: '$specifications.movement', count: { $sum: 1 } } },
        { $project: { _id: 0, name: '$_id', count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Product.aggregate([
        {
          $group: {
            _id: null,
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
          },
        },
      ]),
    ]);

    res.json({
      categories,
      brands,
      movements,
      priceRange: priceStats[0]
        ? { min: priceStats[0].minPrice, max: priceStats[0].maxPrice }
        : { min: 0, max: 5000000 },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get products with filtering, search, sorting, and optional pagination
// @route  GET /api/products
router.get('/', async (req, res) => {
  try {
    const filter = {};

    if (req.query.category) {
      const cats = req.query.category.split(',').map((c) => c.trim()).filter(Boolean);
      filter.category = cats.length > 1 ? { $in: cats } : cats[0];
    }

    if (req.query.brand) {
      const brands = req.query.brand.split(',').map((b) => b.trim()).filter(Boolean);
      filter.brand = brands.length > 1 ? { $in: brands } : brands[0];
    }

    if (req.query.movement) {
      const movements = req.query.movement.split(',').map((m) => m.trim()).filter(Boolean);
      filter['specifications.movement'] =
        movements.length > 1
          ? { $in: movements.map((m) => new RegExp(m, 'i')) }
          : { $regex: movements[0], $options: 'i' };
    }

    if (req.query.inStock === 'true') {
      filter.countInStock = { $gt: 0 };
    }

    if (req.query.featured === 'true') {
      filter.featured = true;
    }

    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice);
    }

    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { brand: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { sku: { $regex: q, $options: 'i' } },
      ];
    }

    const sortMap = {
      featured: { featured: -1, rating: -1, createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { rating: -1, numReviews: -1 },
      newest: { createdAt: -1 },
    };
    const sortBy = sortMap[req.query.sort] || sortMap.featured;

    if (req.query.paginate === 'true' || req.query.page) {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
      const skip = (page - 1) * limit;

      const [products, totalProducts] = await Promise.all([
        Product.find(filter).sort(sortBy).skip(skip).limit(limit),
        Product.countDocuments(filter),
      ]);

      return res.json({
        products,
        page,
        limit,
        totalProducts,
        totalPages: Math.max(1, Math.ceil(totalProducts / limit)),
      });
    }

    const limit = req.query.limit ? Number(req.query.limit) : 0;
    let query = Product.find(filter).sort(sortBy);
    if (limit > 0) query = query.limit(limit);
    const products = await query;
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get related watches by category or brand
// @route  GET /api/products/:id/related
router.get('/:id/related', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    const related = await Product.find({
      _id: { $ne: product._id },
      $or: [{ category: product.category }, { brand: product.brand }],
    })
      .sort({ rating: -1 })
      .limit(4);
    res.json(related);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Get single product by ID
// @route  GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Create a product (Admin)
// @route  POST /api/products
router.post('/', protect, admin, async (req, res) => {
  const {
    name,
    sku,
    price,
    originalPrice,
    description,
    images,
    category,
    brand,
    countInStock,
    featured,
    specifications,
    variants,
  } = req.body;
  try {
    const cleanVariants = Array.isArray(variants) ? variants : [];
    const computedStock =
      cleanVariants.length > 0
        ? cleanVariants.reduce((sum, v) => sum + Number(v.countInStock || 0), 0)
        : Number(countInStock ?? 0);

    const product = new Product({
      name,
      sku: sku || '',
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      description,
      images: Array.isArray(images) && images.length > 0 ? images : [],
      category,
      brand,
      countInStock: computedStock,
      featured: Boolean(featured),
      specifications: specifications || {},
      variants: cleanVariants,
    });
    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @desc   Update a product & notify waitlist if restocked (Admin)
// @route  PUT /api/products/:id
router.put('/:id', protect, admin, async (req, res) => {
  const {
    name,
    sku,
    price,
    originalPrice,
    description,
    images,
    category,
    brand,
    countInStock,
    featured,
    specifications,
    variants,
  } = req.body;
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const previousStock = product.countInStock;

    product.name = name ?? product.name;
    product.sku = sku ?? product.sku;
    product.price = price !== undefined ? Number(price) : product.price;
    product.originalPrice = originalPrice ? Number(originalPrice) : undefined;
    product.description = description ?? product.description;
    product.images = images ?? product.images;
    product.category = category ?? product.category;
    product.brand = brand ?? product.brand;
    product.featured = featured !== undefined ? Boolean(featured) : product.featured;
    if (specifications) {
      product.specifications = { ...product.specifications?.toObject?.(), ...specifications };
    }
    if (Array.isArray(variants)) {
      product.variants = variants;
      if (variants.length > 0) {
        product.countInStock = variants.reduce((sum, v) => sum + Number(v.countInStock || 0), 0);
      } else if (countInStock !== undefined) {
        product.countInStock = Number(countInStock);
      }
    } else if (countInStock !== undefined) {
      product.countInStock = Number(countInStock);
    }

    const updatedProduct = await product.save();

    let notifiedAlerts = 0;
    if (previousStock === 0 && updatedProduct.countInStock > 0) {
      notifiedAlerts = await notifyRestockedSubscribers(updatedProduct);
    }

    res.json({
      ...updatedProduct.toObject(),
      notifiedAlerts,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @desc   Delete a product (Admin)
// @route  DELETE /api/products/:id
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (product) {
      await product.deleteOne();
      res.json({ message: 'Product removed' });
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Create a product review
// @route  POST /api/products/:id/reviews
router.post('/:id/reviews', protect, async (req, res) => {
  const { rating, title, comment } = req.body;
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    if (!comment || !comment.trim()) {
      return res.status(400).json({ message: 'Review comment is required' });
    }

    const alreadyReviewed = product.reviews.find(
      (r) => r.user.toString() === req.user._id.toString()
    );
    if (alreadyReviewed) {
      return res.status(400).json({ message: 'You have already reviewed this timepiece' });
    }

    const hasPurchased = await Order.exists({
      user: req.user._id,
      'orderItems.product': product._id,
      status: { $ne: 'Cancelled' },
    });

    const review = {
      name: req.user.name,
      rating: numericRating,
      title: (title || '').trim(),
      comment: comment.trim(),
      user: req.user._id,
      verifiedPurchase: Boolean(hasPurchased),
    };

    product.reviews.unshift(review);
    product.numReviews = product.reviews.length;
    product.rating = Number(
      (product.reviews.reduce((acc, item) => item.rating + acc, 0) / product.reviews.length).toFixed(1)
    );

    await product.save();
    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Delete a review
// @route  DELETE /api/products/:id/reviews/:reviewId
router.delete('/:id/reviews/:reviewId', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const review = product.reviews.id(req.params.reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this review' });
    }

    review.deleteOne();
    product.numReviews = product.reviews.length;
    product.rating =
      product.reviews.length > 0
        ? Number(
            (product.reviews.reduce((acc, item) => item.rating + acc, 0) / product.reviews.length).toFixed(1)
          )
        : 0;

    await product.save();
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
