const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const ReturnRequest = require('../models/ReturnRequest');
const StockAlert = require('../models/StockAlert');

let server;
let baseUrl;
let adminToken;
let userToken;
let variantProduct;
let soldOutProduct;

const api = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, options);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, ok: res.ok, headers: res.headers, data };
};

describe('CHRONOS Watch Store Full-Stack API Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/chronos_test_suite';
    await mongoose.connect(mongoUri);

    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Category.deleteMany({}),
      Coupon.deleteMany({}),
      ReturnRequest.deleteMany({}),
      StockAlert.deleteMany({}),
    ]);

    await Category.create({ name: 'Mechanical' });
    await Category.create({ name: 'Luxury' });

    await Coupon.create({
      code: 'CHRONOS10',
      discountType: 'percent',
      discountValue: 10,
      minOrderAmount: 10000,
      maxDiscount: 15000,
      isActive: true,
    });

    await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin',
      isVerified: true,
    });

    variantProduct = await Product.create({
      name: 'Omega Speedmaster Test',
      sku: 'TST-OMG-1',
      price: 400000,
      description: 'Hand-wound chronograph',
      images: ['/watch-img/Omega Speedmaster Professional.jpg'],
      category: 'Mechanical',
      brand: 'Omega',
      countInStock: 5,
      featured: true,
      specifications: {
        movement: 'Manual Winding',
        caseDiameter: '42 mm',
        waterResistance: '50m',
      },
      variants: [
        {
          label: '42mm · Steel Bracelet',
          sku: 'TST-OMG-S',
          caseSize: '42 mm',
          strap: 'Steel',
          price: 400000,
          countInStock: 3,
        },
        {
          label: '42mm · Nylon Strap',
          sku: 'TST-OMG-N',
          caseSize: '42 mm',
          strap: 'Nylon',
          price: 375000,
          countInStock: 2,
        },
      ],
    });

    soldOutProduct = await Product.create({
      name: 'Patek Calatrava Test',
      sku: 'TST-PP-0',
      price: 2900000,
      description: 'Ultra-thin dress watch',
      images: ['/watch-img/Patek Philippe Calatrava.jpg'],
      category: 'Luxury',
      brand: 'Patek Philippe',
      countInStock: 0,
      specifications: {
        movement: 'Manual Winding',
        caseDiameter: '39 mm',
      },
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const adminLogin = await api('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'password123' }),
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.token;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  });

  it('sets Helmet security headers and enforces Zod validation on auth', async () => {
    const root = await api('/');
    assert.equal(root.status, 200);
    assert.equal(root.headers.get('x-content-type-options'), 'nosniff');

    const badReg = await api('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', password: '123' }),
    });
    assert.equal(badReg.status, 400);
  });

  it('registers user, verifies email, refreshes cookie, and resets forgotten password', async () => {
    const reg = await api('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bhavya Collector',
        email: 'collector@chronos.in',
        password: 'password123',
      }),
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    assert.ok(reg.data.devVerificationUrl);
    userToken = reg.data.token;

    // Verify Email
    const verifyToken = reg.data.devVerificationUrl.split('/').pop();
    const verifyRes = await api(`/api/auth/verify-email/${verifyToken}`, { method: 'POST' });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.isVerified, true);

    // Refresh cookie check
    const setCookie = reg.headers.get('set-cookie');
    assert.ok(setCookie && setCookie.includes('chronos_refresh='));
    const refreshRes = await api('/api/auth/refresh', {
      method: 'POST',
      headers: { Cookie: setCookie.split(';')[0] },
    });
    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.data.token);

    // Forgot & Reset Password
    const forgot = await api('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'collector@chronos.in' }),
    });
    assert.equal(forgot.status, 200);
    assert.ok(forgot.data.devResetUrl);

    const resetToken = forgot.data.devResetUrl.split('/').pop();
    const reset = await api(`/api/auth/reset-password/${resetToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'newpassword456' }),
    });
    assert.equal(reset.status, 200);

    const loginNew = await api('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'collector@chronos.in', password: 'newpassword456' }),
    });
    assert.equal(loginNew.status, 200);
    userToken = loginNew.data.token;
  });

  it('supports Watch Finder quiz and rejects unauthorized uploads', async () => {
    const finder = await api('/api/products/finder?occasion=everyday&movement=manual&wristSize=medium&budget=luxury');
    assert.equal(finder.status, 200);
    assert.ok(finder.data.length >= 1);
    assert.ok(finder.data[0].matchScore > 0);

    const unauthUpload = await api('/api/upload', { method: 'POST' });
    assert.equal(unauthUpload.status, 401);

    const users = await api('/api/users', { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal(users.status, 200);
    assert.equal(users.data[0].password, undefined);
  });

  it('creates Razorpay sandbox order, verifies HMAC signature, decrements variant stock, and handles returns', async () => {
    const chosenVariant = variantProduct.variants[1]; // 375,000, stock 2

    const rzpOrder = await api('/api/payments/razorpay/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        orderItems: [{ product: variantProduct._id, variantId: chosenVariant._id, quantity: 1 }],
        deliveryOption: 'Standard Insured',
        couponCode: 'CHRONOS10',
      }),
    });
    assert.equal(rzpOrder.status, 200);
    assert.equal(rzpOrder.data.totalPrice, 360000); // 375,000 - 15,000 cap

    const sbxAuth = await api('/api/payments/razorpay/sandbox-authorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ orderId: rzpOrder.data.orderId }),
    });
    assert.equal(sbxAuth.status, 200);

    // Tampered signature must fail
    const badVerify = await api('/api/payments/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        ...sbxAuth.data,
        razorpay_signature: 'tampered_sig',
      }),
    });
    assert.equal(badVerify.status, 400);

    // Valid signature passes & places order
    const orderRes = await api('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        orderItems: [{ product: variantProduct._id, variantId: chosenVariant._id, quantity: 1 }],
        shippingAddress: {
          fullName: 'Bhavya Collector',
          phone: '+91 98250 11223',
          address: '402 Emerald Residency',
          city: 'Nadiad',
          postalCode: '387001',
        },
        paymentMethod: 'Razorpay',
        couponCode: 'CHRONOS10',
        razorpayPayment: sbxAuth.data,
      }),
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.data.isPaid, true);
    assert.equal(orderRes.data.statusHistory.length, 1);

    // Variant stock decremented from 2 -> 1 and product total 5 -> 4
    const afterOrderProd = await api(`/api/products/${variantProduct._id}`);
    assert.equal(afterOrderProd.data.countInStock, 4);
    assert.equal(afterOrderProd.data.variants[1].countInStock, 1);

    // Admin marks order Delivered -> statusHistory appends
    const deliverRes = await api(`/api/orders/${orderRes.data._id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'Delivered' }),
    });
    assert.equal(deliverRes.status, 200);
    assert.equal(deliverRes.data.statusHistory.length, 2);

    // Customer submits Return request & Admin completes -> restores stock back to 5 & 2
    const retCreate = await api('/api/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        orderId: orderRes.data._id,
        requestType: 'Return',
        reason: 'Decided to upgrade to the steel bracelet variant instead.',
      }),
    });
    assert.equal(retCreate.status, 201);

    const retComplete = await api(`/api/returns/${retCreate.data._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'Completed', adminNote: 'Refund processed to source' }),
    });
    assert.equal(retComplete.status, 200);
    assert.equal(retComplete.data.stockRestored, true);

    const restoredProd = await api(`/api/products/${variantProduct._id}`);
    assert.equal(restoredProd.data.countInStock, 5);
    assert.equal(restoredProd.data.variants[1].countInStock, 2);
  });

  it('registers back-in-stock alert and dispatches notification when admin restocks', async () => {
    const alertRes = await api('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: soldOutProduct._id, email: 'waitlist@chronos.in' }),
    });
    assert.equal(alertRes.status, 201);

    const restockRes = await api(`/api/products/${soldOutProduct._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ countInStock: 2 }),
    });
    assert.equal(restockRes.status, 200);
    assert.equal(restockRes.data.notifiedAlerts, 1);

    const alertsList = await api('/api/alerts', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(alertsList.status, 200);
    assert.equal(alertsList.data[0].notified, true);
  });
});
