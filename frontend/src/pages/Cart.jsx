import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { formatINR } from '../utils/format';
import { usePageTitle } from '../utils/seo';
import {
  Trash2,
  ShoppingBag,
  Lock,
  ArrowRight,
  CheckCircle2,
  X,
  Plus,
  Minus,
  Tag,
  MapPin,
  Truck,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';

const loadRazorpaySdk = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const CheckoutModal = ({
  cartItems,
  subtotal,
  appliedCoupon,
  token,
  user,
  onConfirm,
  onClose,
  loading,
}) => {
  const { showToast } = useContext(ToastContext);
  const [step, setStep] = useState(1);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(true);

  const [shipping, setShipping] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [deliveryOption, setDeliveryOption] = useState('Standard Insured');
  const [giftNote, setGiftNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Razorpay');
  const [paymentMeta, setPaymentMeta] = useState({
    upiId: '',
    cardNumber: '',
    cardExpiry: '',
    cardCvv: '',
    bankName: 'HDFC Bank',
  });
  const [errors, setErrors] = useState({});
  const [authorizingRzp, setAuthorizingRzp] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch('/api/users/addresses', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => (res.ok ? res.json() : []))
      .then((addrs) => {
        if (Array.isArray(addrs) && addrs.length > 0) {
          setSavedAddresses(addrs);
          const def = addrs.find((a) => a.isDefault) || addrs[0];
          setShipping({
            fullName: def.fullName,
            phone: def.phone,
            address: def.address,
            city: def.city,
            state: def.state || '',
            postalCode: def.postalCode,
            country: def.country || 'India',
          });
          setSaveAddressToProfile(false);
        }
      })
      .catch(() => {});
  }, [token]);

  const shippingCost =
    deliveryOption === 'Express Concierge'
      ? subtotal >= 100000
        ? 0
        : 499
      : subtotal >= 10000
      ? 0
      : 299;

  const discount = appliedCoupon?.discountAmount || 0;
  const grandTotal = Math.max(0, subtotal + shippingCost - discount);

  const validateStep1 = () => {
    const e = {};
    if (!shipping.fullName.trim()) e.fullName = 'Recipient name is required';
    if (!/^\+?\d[\d\s-]{8,14}$/.test(shipping.phone.trim())) e.phone = 'Valid phone number required';
    if (!shipping.address.trim()) e.address = 'Street address is required';
    if (!shipping.city.trim()) e.city = 'City is required';
    if (!/^\d{6}$/.test(shipping.postalCode.trim())) e.postalCode = 'Enter valid 6-digit PIN';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    setStep((s) => s + 1);
  };

  const persistAddressIfNeeded = () => {
    if (saveAddressToProfile && token) {
      fetch('/api/users/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...shipping, label: 'Home' }),
      }).catch(() => {});
    }
  };

  const handleRazorpayFlow = async () => {
    setAuthorizingRzp(true);
    try {
      const orderRes = await fetch('/api/payments/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          orderItems: cartItems.map((i) => ({
            product: i.product,
            variantId: i.variantId || undefined,
            quantity: i.quantity,
          })),
          deliveryOption,
          couponCode: appliedCoupon?.code || '',
        }),
      });
      const rzpOrder = await orderRes.json();
      if (!orderRes.ok) {
        showToast(rzpOrder.message || 'Unable to initiate Razorpay order', 'error');
        setAuthorizingRzp(false);
        return;
      }

      if (rzpOrder.mode === 'live') {
        const sdkOk = await loadRazorpaySdk();
        if (!sdkOk) {
          showToast('Razorpay SDK failed to load. Check internet connection.', 'error');
          setAuthorizingRzp(false);
          return;
        }
        const options = {
          key: rzpOrder.keyId,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          name: 'CHRONOS Horology',
          description: 'Luxury Timepiece Purchase',
          order_id: rzpOrder.orderId,
          prefill: {
            name: shipping.fullName,
            email: user?.email || '',
            contact: shipping.phone,
          },
          theme: { color: '#b48a1e' },
          handler: async (response) => {
            persistAddressIfNeeded();
            onConfirm({
              shippingAddress: shipping,
              deliveryOption,
              giftNote,
              paymentMethod: 'Razorpay',
              paymentDetails: 'Razorpay Checkout',
              razorpayPayment: response,
            });
          },
          modal: {
            ondismiss: () => setAuthorizingRzp(false),
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        return;
      }

      // Signed Razorpay Test Sandbox flow (HMAC-SHA256 verified end-to-end)
      const authRes = await fetch('/api/payments/razorpay/sandbox-authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ orderId: rzpOrder.orderId }),
      });
      const authData = await authRes.json();
      if (!authRes.ok) {
        showToast(authData.message || 'Sandbox authorization failed', 'error');
        setAuthorizingRzp(false);
        return;
      }

      persistAddressIfNeeded();
      onConfirm({
        shippingAddress: shipping,
        deliveryOption,
        giftNote,
        paymentMethod: 'Razorpay',
        paymentDetails: `Razorpay Sandbox (${rzpOrder.orderId})`,
        razorpayPayment: authData,
      });
    } catch {
      showToast('Payment initiation error', 'error');
    } finally {
      setAuthorizingRzp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (paymentMethod === 'Razorpay') {
      await handleRazorpayFlow();
      return;
    }

    let paymentDetails = '';
    if (paymentMethod === 'UPI') {
      if (!paymentMeta.upiId.includes('@')) {
        showToast('Enter a valid UPI ID (e.g. name@okicici)', 'error');
        return;
      }
      paymentDetails = paymentMeta.upiId;
    } else if (paymentMethod === 'Credit / Debit Card') {
      const digits = paymentMeta.cardNumber.replace(/\s+/g, '');
      if (digits.length < 12) {
        showToast('Enter a valid 16-digit card number', 'error');
        return;
      }
      paymentDetails = `Card ending ${digits.slice(-4)}`;
    } else if (paymentMethod === 'Net Banking') {
      paymentDetails = paymentMeta.bankName;
    }

    persistAddressIfNeeded();
    onConfirm({
      shippingAddress: shipping,
      deliveryOption,
      giftNote,
      paymentMethod,
      paymentDetails,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 style={{ margin: 0 }}>Secure Checkout</h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Step {step} of 3 · {step === 1 ? 'Shipping' : step === 2 ? 'Delivery' : 'Payment'}
            </span>
          </div>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '22px' }}>
          {[
            { n: 1, label: 'Address', icon: MapPin },
            { n: 2, label: 'Delivery', icon: Truck },
            { n: 3, label: 'Payment', icon: CreditCard },
          ].map((s) => {
            const Icon = s.icon;
            const active = step >= s.n;
            return (
              <div
                key={s.n}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  background: active ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                  color: active ? 'var(--primary-color)' : 'var(--text-muted)',
                  border: `1px solid ${active ? 'var(--primary-border)' : 'var(--border-color)'}`,
                }}
              >
                <Icon size={15} /> {s.label}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit}>
          {step === 1 && (
            <div>
              {savedAddresses.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Saved Addresses
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr._id}
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{
                          borderColor: shipping.address === addr.address ? 'var(--primary-color)' : 'var(--border-color)',
                          background: shipping.address === addr.address ? 'var(--primary-soft)' : 'transparent',
                        }}
                        onClick={() => {
                          setShipping({
                            fullName: addr.fullName,
                            phone: addr.phone,
                            address: addr.address,
                            city: addr.city,
                            state: addr.state || '',
                            postalCode: addr.postalCode,
                            country: addr.country || 'India',
                          });
                          setSaveAddressToProfile(false);
                        }}
                      >
                        {addr.label}: {addr.city}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    className={`form-control ${errors.fullName ? 'input-error' : ''}`}
                    value={shipping.fullName}
                    onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                  />
                  {errors.fullName && <span className="field-error">{errors.fullName}</span>}
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    className={`form-control ${errors.phone ? 'input-error' : ''}`}
                    placeholder="+91 98765 43210"
                    value={shipping.phone}
                    onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                  />
                  {errors.phone && <span className="field-error">{errors.phone}</span>}
                </div>
              </div>

              <div className="form-group">
                <label>Street Address</label>
                <input
                  className={`form-control ${errors.address ? 'input-error' : ''}`}
                  placeholder="House/Flat No., Building, Street"
                  value={shipping.address}
                  onChange={(e) => setShipping({ ...shipping, address: e.target.value })}
                />
                {errors.address && <span className="field-error">{errors.address}</span>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>City</label>
                  <input
                    className={`form-control ${errors.city ? 'input-error' : ''}`}
                    value={shipping.city}
                    onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                  />
                  {errors.city && <span className="field-error">{errors.city}</span>}
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input
                    className="form-control"
                    value={shipping.state}
                    onChange={(e) => setShipping({ ...shipping, state: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>PIN Code</label>
                  <input
                    className={`form-control ${errors.postalCode ? 'input-error' : ''}`}
                    maxLength={6}
                    value={shipping.postalCode}
                    onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                  />
                  {errors.postalCode && <span className="field-error">{errors.postalCode}</span>}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', marginBottom: '18px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={saveAddressToProfile}
                  onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                />
                Save this address to my Chronos profile
              </label>

              <button type="button" className="btn" style={{ width: '100%' }} onClick={handleNext}>
                Continue to Delivery <ArrowRight size={16} />
              </button>
            </div>
          )}

          {step === 2 && (
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
                {[
                  {
                    id: 'Standard Insured',
                    title: 'Standard Insured Courier (3–5 Days)',
                    desc: 'Tamper-evident packaging with full transit insurance.',
                    price: subtotal >= 10000 ? 'FREE' : formatINR(299),
                  },
                  {
                    id: 'Express Concierge',
                    title: 'Express White-Glove Concierge (1–2 Days)',
                    desc: 'Priority air dispatch with signature verification. Free over ₹1,00,000.',
                    price: subtotal >= 100000 ? 'FREE' : formatINR(499),
                  },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '14px',
                      borderRadius: '10px',
                      border: `1px solid ${deliveryOption === opt.id ? 'var(--primary-color)' : 'var(--border-color)'}`,
                      background: deliveryOption === opt.id ? 'var(--primary-soft)' : 'var(--bg-color)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input
                        type="radio"
                        name="delivery"
                        checked={deliveryOption === opt.id}
                        onChange={() => setDeliveryOption(opt.id)}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{opt.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{opt.desc}</div>
                      </div>
                    </div>
                    <strong className="font-mono" style={{ color: 'var(--primary-color)' }}>{opt.price}</strong>
                  </label>
                ))}
              </div>

              <div className="form-group">
                <label>Complimentary Gift Box Note (Optional)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Write a personal dedication card message..."
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                  Back
                </button>
                <button type="button" className="btn" style={{ flex: 1 }} onClick={handleNext}>
                  Continue to Payment <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '16px' }}>
                {[
                  { id: 'Razorpay', label: 'Razorpay (Cards/UPI/Net)' },
                  { id: 'UPI', label: 'Direct UPI' },
                  { id: 'Credit / Debit Card', label: 'Credit / Debit Card' },
                  { id: 'Cash on Delivery', label: 'Cash on Delivery' },
                ].map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className="btn btn-outline"
                    style={{
                      fontSize: '0.82rem',
                      borderColor: paymentMethod === method.id ? 'var(--primary-color)' : 'var(--border-color)',
                      background: paymentMethod === method.id ? 'var(--primary-soft)' : 'transparent',
                      color: paymentMethod === method.id ? 'var(--primary-color)' : 'var(--text-main)',
                    }}
                  >
                    {method.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'Razorpay' && (
                <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--primary-soft)', border: '1px solid var(--primary-border)', fontSize: '0.84rem', marginBottom: '16px' }}>
                  <strong style={{ color: 'var(--primary-color)', display: 'block', marginBottom: '4px' }}>
                    Razorpay Cryptographic Checkout
                  </strong>
                  Creates an authoritative server-side Razorpay order and verifies payment using HMAC-SHA256 signatures (uses live Razorpay popup when keys are configured, or signed Test Sandbox locally).
                </div>
              )}

              {paymentMethod === 'UPI' && (
                <div className="form-group">
                  <label>UPI ID</label>
                  <input
                    className="form-control"
                    placeholder="e.g. name@okicici"
                    value={paymentMeta.upiId}
                    onChange={(e) => setPaymentMeta({ ...paymentMeta, upiId: e.target.value })}
                  />
                </div>
              )}

              {paymentMethod === 'Credit / Debit Card' && (
                <div>
                  <div className="form-group">
                    <label>Card Number (Simulated Sandbox)</label>
                    <input
                      className="form-control font-mono"
                      placeholder="4242 4242 4242 4242"
                      maxLength={19}
                      value={paymentMeta.cardNumber}
                      onChange={(e) => setPaymentMeta({ ...paymentMeta, cardNumber: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div className="form-group">
                      <label>Expiry</label>
                      <input
                        className="form-control font-mono"
                        placeholder="MM/YY"
                        maxLength={5}
                        value={paymentMeta.cardExpiry}
                        onChange={(e) => setPaymentMeta({ ...paymentMeta, cardExpiry: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>CVV</label>
                      <input
                        className="form-control font-mono"
                        type="password"
                        placeholder="•••"
                        maxLength={4}
                        value={paymentMeta.cardCvv}
                        onChange={(e) => setPaymentMeta({ ...paymentMeta, cardCvv: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'Cash on Delivery' && (
                <div style={{ padding: '12px 14px', borderRadius: '8px', background: 'var(--surface-subtle)', fontSize: '0.84rem', marginBottom: '16px' }}>
                  Pay via Cash or UPI QR to our armored courier partner upon delivery verification.
                </div>
              )}

              <div style={{ background: 'var(--surface-subtle)', borderRadius: '10px', padding: '14px', marginBottom: '16px' }}>
                <div className="summary-row">
                  <span>Items Subtotal</span>
                  <span className="font-mono">{formatINR(subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>{deliveryOption}</span>
                  <span className="font-mono">{shippingCost === 0 ? 'FREE' : formatINR(shippingCost)}</span>
                </div>
                {discount > 0 && (
                  <div className="summary-row" style={{ color: 'var(--success-color)', fontWeight: 600 }}>
                    <span>Promo ({appliedCoupon.code})</span>
                    <span className="font-mono">-{formatINR(discount)}</span>
                  </div>
                )}
                <hr style={{ borderColor: 'var(--border-color)', margin: '8px 0' }} />
                <div className="summary-row" style={{ color: 'var(--text-main)', fontWeight: 800, fontSize: '1.05rem', marginBottom: 0 }}>
                  <span>Total Payable</span>
                  <span className="font-mono" style={{ color: 'var(--primary-color)' }}>{formatINR(grandTotal)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                  Back
                </button>
                <button type="submit" className="btn" style={{ flex: 1 }} disabled={loading || authorizingRzp}>
                  <ShieldCheck size={17} />
                  {loading || authorizingRzp ? 'Processing Payment...' : `Confirm & Pay ${formatINR(grandTotal)}`}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

const Cart = () => {
  usePageTitle('Shopping Bag & Checkout');
  const { cartItems, totalItems, subtotal, updateQuantity, removeFromCart, clearCart } =
    useContext(CartContext);
  const { user, token } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [showModal, setShowModal] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState(null);

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  useEffect(() => {
    if (searchParams.get('checkout') === '1' && cartItems.length > 0) {
      if (user) setShowModal(true);
      else navigate('/login');
    }
  }, [searchParams, user, cartItems.length, navigate]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to validate promo codes', 'info');
      return;
    }
    if (!couponCode.trim()) return;
    setValidatingCoupon(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: couponCode.trim(), itemsPrice: subtotal }),
      });
      const data = await res.json();
      if (res.ok) {
        setAppliedCoupon(data);
        showToast(data.message, 'success');
      } else {
        setAppliedCoupon(null);
        showToast(data.message || 'Invalid coupon', 'error');
      }
    } catch {
      showToast('Failed to validate promo code', 'error');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleCheckout = () => {
    if (!user) {
      showToast('Please sign in to complete your order', 'info');
      navigate('/login');
      return;
    }
    setShowModal(true);
  };

  const handlePlaceOrder = async (checkoutData) => {
    setPlacing(true);
    try {
      const orderPayload = {
        orderItems: cartItems.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          image: item.image,
          price: item.price,
          variantId: item.variantId || '',
          variantLabel: item.variantLabel || '',
          product: item.product,
        })),
        shippingAddress: checkoutData.shippingAddress,
        paymentMethod: checkoutData.paymentMethod,
        paymentDetails: checkoutData.paymentDetails,
        razorpayPayment: checkoutData.razorpayPayment,
        deliveryOption: checkoutData.deliveryOption,
        giftNote: checkoutData.giftNote,
        couponCode: appliedCoupon?.code || '',
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();
      if (res.ok) {
        clearCart();
        setShowModal(false);
        setPlacedOrderId(data._id);
        showToast('Order confirmed! Thank you for choosing Chronos.', 'success');
      } else {
        showToast(data.message || 'Failed to place order', 'error');
      }
    } catch {
      showToast('Network error placing order. Please try again.', 'error');
    } finally {
      setPlacing(false);
    }
  };

  if (placedOrderId) {
    return (
      <div className="empty-state" style={{ margin: '64px auto', maxWidth: '580px', padding: '48px 28px' }}>
        <CheckCircle2 size={56} style={{ color: 'var(--success-color)', marginBottom: '14px' }} />
        <h2 className="font-display" style={{ fontSize: '2.2rem', marginBottom: '8px' }}>
          Order Confirmed
        </h2>
        <p style={{ marginBottom: '10px' }}>
          Your timepiece is being inspected by our horologists before dispatch.
        </p>
        <p className="font-mono" style={{ color: 'var(--primary-color)', fontWeight: 700, marginBottom: '26px' }}>
          Order #{placedOrderId.substring(0, 12).toUpperCase()}
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to={`/order/${placedOrderId}`} className="btn">View Order &amp; Invoice</Link>
          <Link to="/shop" className="btn btn-outline">Continue Browsing</Link>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="empty-state" style={{ margin: '64px 0' }}>
        <ShoppingBag size={48} style={{ opacity: 0.35, marginBottom: '14px' }} />
        <h2 style={{ marginBottom: '8px' }}>Your Shopping Bag is Empty</h2>
        <p style={{ marginBottom: '24px' }}>Explore our collection and add your next timepiece.</p>
        <Link to="/shop" className="btn">Browse Collection</Link>
      </div>
    );
  }

  const shippingEst = subtotal >= 10000 ? 0 : 299;
  const discountEst = appliedCoupon?.discountAmount || 0;
  const finalTotalEst = Math.max(0, subtotal + shippingEst - discountEst);

  return (
    <>
      {showModal && (
        <CheckoutModal
          cartItems={cartItems}
          subtotal={subtotal}
          appliedCoupon={appliedCoupon}
          token={token}
          user={user}
          onConfirm={handlePlaceOrder}
          onClose={() => setShowModal(false)}
          loading={placing}
        />
      )}

      <div style={{ padding: '36px 0 64px' }}>
        <h1 className="font-display" style={{ fontSize: '2.2rem', marginBottom: '4px' }}>Shopping Bag</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
          {totalItems} {totalItems === 1 ? 'timepiece' : 'timepieces'} ready for dispatch
        </p>

        {!user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 18px', borderRadius: '10px', background: 'var(--primary-soft)', border: '1px solid var(--primary-border)', marginBottom: '22px', fontSize: '0.88rem' }}>
            <Lock size={16} style={{ color: 'var(--primary-color)' }} />
            <span>
              Browsing as a guest — <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: 700 }}>Sign in</Link> when you are ready to checkout.
            </span>
          </div>
        )}

        <div className="cart-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {cartItems.map((item) => {
              const key = item.lineKey || item.product;
              return (
                <div key={key} className="cart-item">
                  <Link to={`/product/${item.product}`}>
                    <img src={item.image || 'https://placehold.co/100x100?text=Watch'} alt={item.name} className="cart-item-img" />
                  </Link>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {item.brand && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--primary-color)', fontWeight: 700, textTransform: 'uppercase' }}>
                        {item.brand}
                      </div>
                    )}
                    <Link to={`/product/${item.product}`} style={{ fontWeight: 700, fontSize: '1rem', display: 'block' }}>
                      {item.name}
                    </Link>
                    {item.variantLabel && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {item.variantLabel}
                      </div>
                    )}
                    <div className="font-mono" style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '3px' }}>
                      {formatINR(item.price)} each
                    </div>
                  </div>

                  <div className="qty-stepper">
                    <button
                      type="button"
                      onClick={() => updateQuantity(key, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(key, item.quantity + 1)}
                      disabled={item.quantity >= (item.countInStock || 10)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className="font-mono" style={{ fontWeight: 700, color: 'var(--primary-color)', minWidth: '105px', textAlign: 'right' }}>
                    {formatINR(item.price * item.quantity)}
                  </div>

                  <button
                    onClick={() => removeFromCart(key)}
                    className="nav-icon-btn nav-logout"
                    title="Remove item"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="order-summary-box">
            <h3 style={{ marginBottom: '16px' }}>Order Summary</h3>

            <form onSubmit={handleApplyCoupon} style={{ marginBottom: '18px' }}>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                Promo Code
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Try CHRONOS10"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  style={{ padding: '8px 10px', fontSize: '0.84rem' }}
                />
                <button type="submit" className="btn btn-outline btn-sm" disabled={validatingCoupon}>
                  {validatingCoupon ? '...' : 'Apply'}
                </button>
              </div>
              {appliedCoupon && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--success-color)', fontWeight: 600, marginTop: '6px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Tag size={12} /> {appliedCoupon.code} applied (-{formatINR(appliedCoupon.discountAmount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponCode('');
                    }}
                    style={{ background: 'none', border: 'none', color: 'var(--danger-color)', cursor: 'pointer', fontSize: '0.75rem' }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            <div className="summary-row">
              <span>Items ({totalItems})</span>
              <span className="font-mono">{formatINR(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Standard Insured Shipping</span>
              <span className="font-mono" style={{ color: shippingEst === 0 ? 'var(--success-color)' : 'inherit' }}>
                {shippingEst === 0 ? 'FREE' : formatINR(shippingEst)}
              </span>
            </div>
            {discountEst > 0 && (
              <div className="summary-row" style={{ color: 'var(--success-color)', fontWeight: 600 }}>
                <span>Promo Discount</span>
                <span className="font-mono">-{formatINR(discountEst)}</span>
              </div>
            )}
            <hr style={{ borderColor: 'var(--border-color)', margin: '14px 0' }} />
            <div className="summary-row" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-main)' }}>
              <span>Estimated Total</span>
              <span className="font-mono" style={{ color: 'var(--primary-color)' }}>{formatINR(finalTotalEst)}</span>
            </div>

            <button className="btn btn-lg" style={{ width: '100%', marginTop: '16px' }} onClick={handleCheckout}>
              {user ? <><ArrowRight size={17} /> Proceed to Checkout</> : <><Lock size={17} /> Sign In to Checkout</>}
            </button>

            <Link to="/shop" style={{ display: 'block', textAlign: 'center', marginTop: '14px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              ← Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default Cart;
