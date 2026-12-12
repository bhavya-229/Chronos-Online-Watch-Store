const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/authMiddleware');

// @desc   Get logged-in user's profile (with wishlist & addresses)
// @route  GET /api/users/profile
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password').populate('wishlist');
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Update logged-in user's profile
// @route  PUT /api/users/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    if (req.body.phone !== undefined) user.phone = req.body.phone;

    if (req.body.password) {
      if (!req.body.oldPassword) {
        return res.status(400).json({ message: 'Old password is required to set a new password' });
      }
      const isMatch = await user.matchPassword(req.body.oldPassword);
      if (!isMatch) {
        return res.status(401).json({ message: 'Incorrect old password' });
      }
      user.password = req.body.password;
    }

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      role: updatedUser.role,
      addresses: updatedUser.addresses,
      token: req.headers.authorization.split(' ')[1],
    });
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Email already exists' });
    } else {
      res.status(500).json({ message: error.message });
    }
  }
});

// ─── WISHLIST ROUTES (DB-Persisted) ───

// @desc   Get user wishlist
// @route  GET /api/users/wishlist
router.get('/wishlist', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('wishlist');
    res.json(user ? user.wishlist : []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Sync guest wishlist IDs into DB wishlist
// @route  POST /api/users/wishlist/sync
router.post('/wishlist/sync', protect, async (req, res) => {
  try {
    const { productIds } = req.body;
    if (Array.isArray(productIds) && productIds.length > 0) {
      const validProducts = await Product.find({ _id: { $in: productIds } }).select('_id');
      const validIds = validProducts.map((p) => p._id);
      await User.findByIdAndUpdate(req.user._id, {
        $addToSet: { wishlist: { $each: validIds } },
      });
    }
    const user = await User.findById(req.user._id).populate('wishlist');
    res.json(user ? user.wishlist : []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Add product to wishlist
// @route  POST /api/users/wishlist
router.post('/wishlist', protect, async (req, res) => {
  try {
    const { productId } = req.body;
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { wishlist: product._id } },
      { new: true }
    ).populate('wishlist');
    res.json(user.wishlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Remove product from wishlist
// @route  DELETE /api/users/wishlist/:productId
router.delete('/wishlist/:productId', protect, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { wishlist: req.params.productId } },
      { new: true }
    ).populate('wishlist');
    res.json(user.wishlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── SAVED ADDRESSES ROUTES ───

// @desc   Get saved addresses
// @route  GET /api/users/addresses
router.get('/addresses', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('addresses');
    res.json(user ? user.addresses : []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Add saved address
// @route  POST /api/users/addresses
router.post('/addresses', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { label, fullName, phone, address, city, state, postalCode, country, isDefault } = req.body;
    if (!fullName || !phone || !address || !city || !postalCode) {
      return res.status(400).json({ message: 'All address fields are required' });
    }

    if (isDefault || user.addresses.length === 0) {
      user.addresses.forEach((a) => (a.isDefault = false));
    }

    user.addresses.push({
      label: label || 'Home',
      fullName,
      phone,
      address,
      city,
      state: state || '',
      postalCode,
      country: country || 'India',
      isDefault: Boolean(isDefault || user.addresses.length === 0),
    });

    await user.save();
    res.status(201).json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Update saved address or set default
// @route  PUT /api/users/addresses/:addressId
router.put('/addresses/:addressId', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const addr = user.addresses.id(req.params.addressId);
    if (!addr) return res.status(404).json({ message: 'Address not found' });

    if (req.body.isDefault) {
      user.addresses.forEach((a) => (a.isDefault = false));
    }

    ['label', 'fullName', 'phone', 'address', 'city', 'state', 'postalCode', 'country', 'isDefault'].forEach(
      (field) => {
        if (req.body[field] !== undefined) addr[field] = req.body[field];
      }
    );

    await user.save();
    res.json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Delete saved address
// @route  DELETE /api/users/addresses/:addressId
router.delete('/addresses/:addressId', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const addr = user.addresses.id(req.params.addressId);
    if (!addr) return res.status(404).json({ message: 'Address not found' });

    const wasDefault = addr.isDefault;
    addr.deleteOne();
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    res.json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── ADMIN USER ROUTES ───

// @desc   Get all users (Admin, password excluded)
// @route  GET /api/users
router.get('/', protect, admin, async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Delete user (Admin)
// @route  DELETE /api/users/:id
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own admin account' });
    }
    const user = await User.findById(req.params.id);
    if (user) {
      await user.deleteOne();
      res.json({ message: 'User removed' });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Update user (Admin)
// @route  PUT /api/users/:id
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (user) {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      user.role = req.body.role || user.role;
      const updatedUser = await user.save();
      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Create user (Admin)
// @route  POST /api/users
router.post('/', protect, admin, async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const user = await User.create({ name, email, password, role: role || 'user' });
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
