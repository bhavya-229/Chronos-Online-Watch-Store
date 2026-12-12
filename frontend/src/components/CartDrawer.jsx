import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { formatINR } from '../utils/format';
import { X, ShoppingBag, Trash2, Plus, Minus, ArrowRight, ShieldCheck } from 'lucide-react';

const FREE_SHIPPING_THRESHOLD = 10000;

const CartDrawer = () => {
  const {
    cartItems,
    totalItems,
    subtotal,
    updateQuantity,
    removeFromCart,
    isDrawerOpen,
    closeDrawer,
  } = useContext(CartContext);
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  const progress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <div className="drawer-backdrop no-print" onClick={closeDrawer}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShoppingBag size={20} style={{ color: 'var(--primary-color)' }} />
            <h3 style={{ fontSize: '1.05rem', margin: 0 }}>Your Bag ({totalItems})</h3>
          </div>
          <button className="modal-close" onClick={closeDrawer} aria-label="Close bag">
            <X size={20} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 22px' }}>
          {cartItems.length > 0 && (
            <div className="shipping-meter">
              {remaining === 0 ? (
                <span style={{ color: 'var(--success-color)', fontWeight: 600 }}>
                  ✓ You unlocked FREE Insured Delivery!
                </span>
              ) : (
                <span>
                  Add <strong className="font-mono">{formatINR(remaining)}</strong> more for FREE Insured Delivery
                </span>
              )}
              <div className="shipping-meter-bar">
                <div className="shipping-meter-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {cartItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 16px', color: 'var(--text-muted)' }}>
              <ShoppingBag size={44} style={{ opacity: 0.3, marginBottom: '12px' }} />
              <p style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '6px' }}>
                Your shopping bag is empty
              </p>
              <p style={{ fontSize: '0.86rem', marginBottom: '20px' }}>
                Explore our Swiss mechanicals, divers, and smart timepieces.
              </p>
              <button
                className="btn"
                onClick={() => {
                  closeDrawer();
                  navigate('/shop');
                }}
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {cartItems.map((item) => {
                const key = item.lineKey || item.product;
                return (
                <div
                  key={key}
                  style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-color)',
                  }}
                >
                  <img
                    src={item.image || 'https://placehold.co/80x80?text=Watch'}
                    alt={item.name}
                    style={{
                      width: '68px',
                      height: '68px',
                      objectFit: 'contain',
                      background: '#fff',
                      borderRadius: '8px',
                      padding: '4px',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {item.brand && (
                      <div style={{ fontSize: '0.68rem', color: 'var(--primary-color)', fontWeight: 700, textTransform: 'uppercase' }}>
                        {item.brand}
                      </div>
                    )}
                    <Link
                      to={`/product/${item.product}`}
                      onClick={closeDrawer}
                      style={{ fontWeight: 600, fontSize: '0.88rem', display: 'block', marginBottom: '2px' }}
                    >
                      {item.name}
                    </Link>
                    {item.variantLabel && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                        {item.variantLabel}
                      </div>
                    )}
                    <div className="font-mono" style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '8px' }}>
                      {formatINR(item.price * item.quantity)}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div className="qty-stepper" style={{ transform: 'scale(0.88)', transformOrigin: 'left' }}>
                        <button
                          type="button"
                          onClick={() => updateQuantity(key, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(key, item.quantity + 1)}
                          disabled={item.quantity >= (item.countInStock || 10)}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(key)}
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                        title="Remove"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div style={{ padding: '18px 22px', borderTop: '1px solid var(--border-color)', background: 'var(--surface-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.9rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
              <span className="font-mono" style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                {formatINR(subtotal)}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
              <ShieldCheck size={14} style={{ color: 'var(--success-color)' }} />
              Promo codes & delivery options applied at checkout
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '10px' }}>
              <button
                className="btn btn-outline"
                onClick={() => {
                  closeDrawer();
                  navigate('/cart');
                }}
              >
                View Cart
              </button>
              <button
                className="btn"
                onClick={() => {
                  closeDrawer();
                  navigate('/cart?checkout=1');
                }}
              >
                Checkout <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartDrawer;
