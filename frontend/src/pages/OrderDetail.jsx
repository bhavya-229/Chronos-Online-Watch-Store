import React, { useContext, useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { formatINR, formatDate, formatDateTime, ORDER_STATUS_CONFIG } from '../utils/format';
import { usePageTitle } from '../utils/seo';
import {
  Package,
  MapPin,
  CreditCard,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  ArrowLeft,
  ShoppingBag,
  Printer,
  Gift,
  Award,
  RotateCcw,
  X,
} from 'lucide-react';

const STEPS = ['Processing', 'Shipped', 'Delivered'];

const OrderDetail = () => {
  const { id } = useParams();
  usePageTitle(`Order #${id?.slice(0, 8).toUpperCase()}`);
  const { user, token } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [returnReq, setReturnReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnForm, setReturnForm] = useState({ requestType: 'Return', reason: '' });
  const [submittingReturn, setSubmittingReturn] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    const fetchOrder = async () => {
      try {
        const [ordRes, retRes] = await Promise.all([
          fetch(`/api/orders/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/returns/my', { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        if (ordRes.ok) {
          setOrder(await ordRes.json());
        } else {
          const data = await ordRes.json();
          setError(data.message || 'Order not found.');
        }

        if (retRes.ok) {
          const myReturns = await retRes.json();
          const match = (myReturns || []).find((r) => (r.order?._id || r.order) === id);
          if (match) setReturnReq(match);
        }
      } catch {
        setError('Failed to load order details.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id, user, token, navigate]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${id}/cancel`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setOrder(data);
        showToast('Order cancelled and stock restored.', 'info');
      } else {
        showToast(data.message || 'Could not cancel order', 'error');
      }
    } catch {
      showToast('Network error cancelling order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    setSubmittingReturn(true);
    try {
      const res = await fetch('/api/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          orderId: order._id,
          requestType: returnForm.requestType,
          reason: returnForm.reason,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setReturnReq(data);
        setShowReturnModal(false);
        showToast('Service / Return request submitted successfully.', 'success');
      } else {
        showToast(data.message || 'Could not submit request', 'error');
      }
    } catch {
      showToast('Network error submitting request', 'error');
    } finally {
      setSubmittingReturn(false);
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
        <Package size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
        <p>Loading order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="empty-state" style={{ margin: '60px 0' }}>
        <XCircle size={48} style={{ color: 'var(--danger-color)', marginBottom: '12px' }} />
        <h3>{error || 'Order not found'}</h3>
        <Link to="/dashboard" className="btn btn-outline" style={{ marginTop: '16px' }}>
          <ArrowLeft size={15} /> Back to My Orders
        </Link>
      </div>
    );
  }

  const status = order.status || 'Processing';
  const cfg = ORDER_STATUS_CONFIG[status] || ORDER_STATUS_CONFIG.Processing;
  const stepIdx = status === 'Pending' ? 0 : STEPS.indexOf(status);

  const iconMap = {
    Pending: Clock,
    Processing: Clock,
    Shipped: Truck,
    Delivered: CheckCircle2,
    Cancelled: XCircle,
  };
  const StatusIcon = iconMap[status] || Clock;
  const canCancel = ['Pending', 'Processing'].includes(status);
  const canReturn = status === 'Delivered' && !returnReq;

  return (
    <div style={{ padding: '36px 0 64px', maxWidth: '980px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <Link to="/dashboard" className="btn btn-outline btn-sm no-print" style={{ marginBottom: '16px' }}>
          <ArrowLeft size={15} /> Back to My Orders
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
          <div>
            <h1 className="font-display" style={{ fontSize: '2.1rem', marginBottom: '4px' }}>
              Chronos Tax Invoice &amp; Order Status
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Order <span className="font-mono" style={{ fontWeight: 700, color: 'var(--text-main)' }}>#{order._id.toUpperCase()}</span>
              {' · '}Placed on {formatDate(order.createdAt)}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: cfg.bg, color: cfg.color, padding: '6px 14px', borderRadius: '999px', fontWeight: 700, fontSize: '0.85rem' }}>
              <StatusIcon size={15} /> {cfg.label}
            </span>
            <button onClick={() => window.print()} className="btn btn-outline btn-sm no-print">
              <Printer size={15} /> Print Invoice
            </button>
            {canCancel && (
              <button
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="btn btn-danger btn-sm no-print"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
            {canReturn && (
              <button
                onClick={() => setShowReturnModal(true)}
                className="btn btn-gold-outline btn-sm no-print"
              >
                <RotateCcw size={14} /> Return / Warranty
              </button>
            )}
          </div>
        </div>
      </div>

      {returnReq && (
        <div
          style={{
            padding: '14px 18px',
            borderRadius: '10px',
            background: 'var(--primary-soft)',
            border: '1px solid var(--primary-border)',
            marginBottom: '20px',
            fontSize: '0.88rem',
          }}
        >
          <strong style={{ color: 'var(--primary-color)' }}>
            {returnReq.requestType} Status: {returnReq.status}
          </strong>
          <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            Reason: {returnReq.reason}
            {returnReq.adminNote && (
              <div style={{ marginTop: '4px', color: 'var(--text-main)' }}>
                <strong>Concierge Update:</strong> {returnReq.adminNote}
              </div>
            )}
          </div>
        </div>
      )}

      {status !== 'Cancelled' && (
        <div className="order-progress-card">
          <div className="order-progress-track">
            {STEPS.map((step, i) => {
              const done = i <= stepIdx;
              const StepIcon = iconMap[step];
              return (
                <React.Fragment key={step}>
                  <div className="order-progress-step">
                    <div
                      className="order-progress-dot"
                      style={{
                        background: done ? 'var(--primary-color)' : 'var(--surface-subtle)',
                        color: done ? 'var(--primary-contrast)' : 'var(--text-muted)',
                        border: `2px solid ${done ? 'var(--primary-color)' : 'var(--border-color)'}`,
                      }}
                    >
                      <StepIcon size={16} />
                    </div>
                    <span style={{ fontSize: '0.8rem', fontWeight: done ? 700 : 500, color: done ? 'var(--primary-color)' : 'var(--text-muted)' }}>
                      {step}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className="order-progress-line" style={{ background: i < stepIdx ? 'var(--primary-color)' : 'var(--border-color)' }} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
          {order.trackingNumber && (
            <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', fontSize: '0.84rem', textAlign: 'center' }}>
              Courier Tracking ID: <strong className="font-mono" style={{ color: 'var(--primary-color)' }}>{order.trackingNumber}</strong>
            </div>
          )}
        </div>
      )}

      <div className="order-detail-grid">
        <div>
          <div className="order-detail-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <ShoppingBag size={18} style={{ color: 'var(--primary-color)' }} />
              <h4 style={{ margin: 0 }}>Timepieces Ordered ({order.orderItems?.length || 0})</h4>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {order.orderItems?.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '12px',
                    background: 'var(--bg-color)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{ width: '64px', height: '64px', objectFit: 'contain', background: '#fff', borderRadius: '8px', padding: '4px' }}
                    onError={(e) => { e.target.src = 'https://placehold.co/70x70?text=Watch'; }}
                  />
                  <div style={{ flex: 1 }}>
                    <Link to={`/product/${item.product}`} style={{ fontWeight: 700 }}>{item.name}</Link>
                    {item.variantLabel && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--primary-color)' }}>{item.variantLabel}</div>
                    )}
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Qty: {item.quantity || item.qty} × {formatINR(item.price)}
                    </div>
                  </div>
                  <div className="font-mono" style={{ fontWeight: 700, color: 'var(--primary-color)' }}>
                    {formatINR(item.price * (item.quantity || item.qty))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="order-detail-card" style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <MapPin size={18} style={{ color: 'var(--primary-color)' }} />
              <h4 style={{ margin: 0 }}>Delivery Destination</h4>
            </div>
            {order.shippingAddress && (
              <address style={{ fontStyle: 'normal', color: 'var(--text-muted)', lineHeight: 1.75, fontSize: '0.9rem' }}>
                <strong style={{ color: 'var(--text-main)', display: 'block' }}>
                  {order.shippingAddress.fullName || order.user?.name || 'Customer'}
                </strong>
                {order.shippingAddress.address}<br />
                {order.shippingAddress.city}{order.shippingAddress.state ? `, ${order.shippingAddress.state}` : ''} – {order.shippingAddress.postalCode}<br />
                {order.shippingAddress.country || 'India'}
                {order.shippingAddress.phone && <><br />Phone: {order.shippingAddress.phone}</>}
              </address>
            )}
            {order.giftNote && (
              <div style={{ marginTop: '14px', padding: '10px 14px', borderRadius: '8px', background: 'var(--primary-soft)', fontSize: '0.84rem', display: 'flex', gap: '8px' }}>
                <Gift size={16} style={{ color: 'var(--primary-color)', flexShrink: 0, marginTop: '2px' }} />
                <span><strong>Gift Note:</strong> "{order.giftNote}"</span>
              </div>
            )}
          </div>

          {/* Audit Status History Timeline */}
          {Array.isArray(order.statusHistory) && order.statusHistory.length > 0 && (
            <div className="order-detail-card" style={{ marginTop: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
                <Clock size={18} style={{ color: 'var(--primary-color)' }} />
                <h4 style={{ margin: 0 }}>Order Audit Timeline</h4>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {order.statusHistory.map((h, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '0.84rem', borderLeft: '2px solid var(--primary-color)', paddingLeft: '12px' }}>
                    <div>
                      <strong style={{ color: 'var(--primary-color)' }}>{h.status}</strong>
                      {h.note && <div style={{ color: 'var(--text-muted)' }}>{h.note}</div>}
                    </div>
                    <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatDateTime(h.changedAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="order-detail-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <CreditCard size={18} style={{ color: 'var(--primary-color)' }} />
              <h4 style={{ margin: 0 }}>Payment Summary</h4>
            </div>
            <div className="summary-row">
              <span>Items Subtotal</span>
              <span className="font-mono">{formatINR(order.itemsPrice || order.totalPrice)}</span>
            </div>
            <div className="summary-row">
              <span>{order.deliveryOption || 'Standard Insured'}</span>
              <span className="font-mono" style={{ color: !order.shippingPrice ? 'var(--success-color)' : 'inherit' }}>
                {!order.shippingPrice ? 'FREE' : formatINR(order.shippingPrice)}
              </span>
            </div>
            {order.discountAmount > 0 && (
              <div className="summary-row" style={{ color: 'var(--success-color)', fontWeight: 600 }}>
                <span>Promo ({order.couponCode})</span>
                <span className="font-mono">-{formatINR(order.discountAmount)}</span>
              </div>
            )}
            <hr style={{ borderColor: 'var(--border-color)', margin: '12px 0' }} />
            <div className="summary-row" style={{ fontWeight: 800, fontSize: '1.08rem', color: 'var(--text-main)' }}>
              <span>Total</span>
              <span className="font-mono" style={{ color: 'var(--primary-color)' }}>{formatINR(order.totalPrice)}</span>
            </div>

            <div style={{ marginTop: '16px', padding: '14px', background: 'var(--bg-color)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.84rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Method</span>
                <strong>{order.paymentMethod}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Payment Status</span>
                <strong style={{ color: order.isPaid ? 'var(--success-color)' : 'var(--warning-color)' }}>
                  {order.isPaid ? 'Verified & Paid' : 'Pay on Delivery'}
                </strong>
              </div>
              {order.paymentResult?.transactionId && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Ref ID</span>
                  <span className="font-mono">{order.paymentResult.transactionId}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Ordered</span>
                <span>{formatDateTime(order.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Digital Chronos Authenticity Certificate */}
          <div
            className="order-detail-card"
            style={{
              marginTop: '20px',
              background: 'var(--primary-soft)',
              border: '1.5px solid var(--primary-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <Award size={20} style={{ color: 'var(--primary-color)' }} />
              <h4 className="font-display" style={{ margin: 0, fontSize: '1.2rem' }}>
                Certificate of Authenticity
              </h4>
            </div>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: 1.65, marginBottom: '12px' }}>
              CHRONOS certifies that all timepieces in Order{' '}
              <strong className="font-mono" style={{ color: 'var(--text-main)' }}>
                #{order._id.substring(0, 10).toUpperCase()}
              </strong>{' '}
              passed our 14-point mechanical, serial, and casing authentication inspection.
            </p>
            <div style={{ fontSize: '0.76rem', color: 'var(--primary-color)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>
              ✓ Official Seal · Chronos Horology Lab
            </div>
          </div>
        </div>
      </div>

      {showReturnModal && (
        <div className="modal-overlay" onClick={() => setShowReturnModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0 }}>Request Return / Warranty Service</h3>
              <button className="modal-close" onClick={() => setShowReturnModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmitReturn}>
              <div className="form-group">
                <label>Request Type</label>
                <select
                  className="form-control"
                  value={returnForm.requestType}
                  onChange={(e) => setReturnForm({ ...returnForm, requestType: e.target.value })}
                >
                  <option value="Return">7-Day Return &amp; Refund</option>
                  <option value="Exchange">Exchange for Another Variant / Model</option>
                  <option value="Warranty Service">Warranty Service / Sizing Adjustment</option>
                </select>
              </div>
              <div className="form-group">
                <label>Details &amp; Reason</label>
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder="Describe your request (minimum 10 characters)..."
                  value={returnForm.reason}
                  onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn" style={{ width: '100%' }} disabled={submittingReturn}>
                {submittingReturn ? 'Submitting Request...' : 'Submit Concierge Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetail;
