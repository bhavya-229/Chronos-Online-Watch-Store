const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const {
  validate,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('../middleware/validateMiddleware');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/mailer');

const router = express.Router();

const getJwtSecret = () => process.env.JWT_SECRET || 'secret123';
const getRefreshSecret = () => process.env.JWT_REFRESH_SECRET || `${getJwtSecret()}_refresh`;

const generateAccessToken = (id) =>
  jwt.sign({ id }, getJwtSecret(), { expiresIn: '7d' });

const generateRefreshToken = (id) =>
  jwt.sign({ id }, getRefreshSecret(), { expiresIn: '30d' });

const setRefreshCookie = (res, token) => {
  res.cookie('chronos_refresh', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
};

const buildClientOrigin = (req) =>
  process.env.CLIENT_URL || req.headers.origin || 'http://localhost:3000';

const formatAuthResponse = (user, token, extra = {}) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: user.role,
  isVerified: Boolean(user.isVerified),
  addresses: user.addresses || [],
  token,
  ...extra,
});

// @desc   Register user & send verification email
// @route  POST /api/auth/register
router.post('/register', validate(registerSchema), async (req, res) => {
  const { name, email, password, phone } = req.body;
  try {
    const normalizedEmail = email.toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const user = new User({
      name,
      email: normalizedEmail,
      password,
      phone: phone || '',
    });

    const rawVerifyToken = user.getVerificationToken();
    await user.save();

    const verifyUrl = `${buildClientOrigin(req)}/verify-email/${rawVerifyToken}`;
    const mailResult = await sendVerificationEmail(user, verifyUrl);

    const accessToken = generateAccessToken(user._id);
    setRefreshCookie(res, generateRefreshToken(user._id));

    const extra = mailResult.mode === 'preview' ? { devVerificationUrl: `/verify-email/${rawVerifyToken}` } : {};
    res.status(201).json(formatAuthResponse(user, accessToken, extra));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Login user & issue access + httpOnly refresh cookie
// @route  POST /api/auth/login
router.post('/login', validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (user && (await user.matchPassword(password))) {
      const accessToken = generateAccessToken(user._id);
      setRefreshCookie(res, generateRefreshToken(user._id));
      return res.json(formatAuthResponse(user, accessToken));
    }
    return res.status(401).json({ message: 'Invalid email or password' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// @desc   Refresh access token using httpOnly cookie
// @route  POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  const refreshToken = req.cookies?.chronos_refresh;
  if (!refreshToken) {
    return res.status(401).json({ message: 'No refresh token' });
  }
  try {
    const decoded = jwt.verify(refreshToken, getRefreshSecret());
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ message: 'User not found' });
    const accessToken = generateAccessToken(user._id);
    return res.json(formatAuthResponse(user, accessToken));
  } catch {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
});

// @desc   Logout & clear httpOnly refresh cookie
// @route  POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('chronos_refresh', { httpOnly: true, sameSite: 'lax' });
  res.json({ message: 'Logged out successfully' });
});

// @desc   Verify email with token
// @route  POST /api/auth/verify-email/:token
router.post('/verify-email/:token', async (req, res) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      verificationToken: hashed,
      verificationExpire: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ message: 'Verification link is invalid or has expired' });
    }
    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationExpire = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully!', isVerified: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Resend verification email
// @route  POST /api/auth/resend-verification
router.post('/resend-verification', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isVerified) return res.json({ message: 'Email is already verified', isVerified: true });

    const rawVerifyToken = user.getVerificationToken();
    await user.save();

    const verifyUrl = `${buildClientOrigin(req)}/verify-email/${rawVerifyToken}`;
    const mailResult = await sendVerificationEmail(user, verifyUrl);

    res.json({
      message: 'Verification email dispatched.',
      ...(mailResult.mode === 'preview' ? { devVerificationUrl: `/verify-email/${rawVerifyToken}` } : {}),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Forgot password — send reset email
// @route  POST /api/auth/forgot-password
router.post('/forgot-password', validate(forgotPasswordSchema), async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() });
    if (!user) {
      return res.json({
        message: 'If an account matches that email, a password reset link has been sent.',
      });
    }

    const rawResetToken = user.getResetPasswordToken();
    await user.save();

    const resetUrl = `${buildClientOrigin(req)}/reset-password/${rawResetToken}`;
    const mailResult = await sendPasswordResetEmail(user, resetUrl);

    res.json({
      message: 'If an account matches that email, a password reset link has been sent.',
      ...(mailResult.mode === 'preview' ? { devResetUrl: `/reset-password/${rawResetToken}` } : {}),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc   Reset password using token
// @route  POST /api/auth/reset-password/:token
router.post('/reset-password/:token', validate(resetPasswordSchema), async (req, res) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpire: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ message: 'Password reset link is invalid or has expired' });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now sign in.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
