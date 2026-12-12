import React, { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { ToastContext } from '../context/ToastContext';
import { formatINR, calcDiscountPercent } from '../utils/format';
import { X, ShoppingCart, Star, Plus, Minus, ArrowUpRight } from 'lucide-react';

const QuickViewModal = ({ product, onClose }) => {
  const { addToCart } = useContext(CartContext);
  const { showToast } = useContext(ToastContext);
  const [qty, setQty] = useState(1);

  if (!product) return null;

  const discount = calcDiscountPercent(product.price, product.originalPrice);
  const specs = product.specifications || {};

  const handleAdd = () => {
    addToCart(product, qty, { openDrawer: true });
    showToast(`${product.name} added to your bag`, 'success');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box"
        style={{ maxWidth: '760px', padding: '28px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header" style={{ marginBottom: '12px' }}>
          <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', color: 'var(--primary-color)' }}>
            {product.brand} · {product.category}
          </span>
          <button className="modal-close" onClick={onClose} aria-label="Close Quick View">
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '26px', alignItems: 'center' }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '20px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <img
              src={product.images?.[0] || 'https://placehold.co/400x400?text=Watch'}
              alt={product.name}
              style={{ width: '100%', maxHeight: '280px', objectFit: 'contain' }}
            />
          </div>

          <div>
            <h2 className="font-display" style={{ fontSize: '1.85rem', marginBottom: '8px', lineHeight: 1.15 }}>
              {product.name}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Star size={15} fill="var(--primary-color)" stroke="var(--primary-color)" />
              <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{product.rating}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                ({product.numReviews} reviews)
              </span>
            </div>

            <div className="product-price-row" style={{ marginBottom: '14px' }}>
              <span className="product-price" style={{ fontSize: '1.45rem' }}>{formatINR(product.price)}</span>
              {product.originalPrice > product.price && (
                <>
                  <span className="product-original-price">{formatINR(product.originalPrice)}</span>
                  <span className="badge-pill badge-discount">{discount}% OFF</span>
                </>
              )}
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.65, marginBottom: '16px' }}>
              {product.description}
            </p>

            <div className="specs-grid" style={{ margin: '12px 0 18px' }}>
              <div className="spec-item">
                <span className="spec-label">Movement</span>
                <span className="spec-val">{specs.movement || 'Automatic'}</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Case Size</span>
                <span className="spec-val">{specs.caseDiameter || '40 mm'}</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Water Resistance</span>
                <span className="spec-val">{specs.waterResistance || '100m'}</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Availability</span>
                <span className="spec-val" style={{ color: product.countInStock > 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
                  {product.countInStock > 0 ? `${product.countInStock} in stock` : 'Out of Stock'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {product.countInStock > 0 && (
                <div className="qty-stepper">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
                    <Minus size={14} />
                  </button>
                  <span>{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(product.countInStock, q + 1))} disabled={qty >= product.countInStock}>
                    <Plus size={14} />
                  </button>
                </div>
              )}
              <button
                className="btn"
                style={{ flex: 1 }}
                disabled={product.countInStock === 0}
                onClick={handleAdd}
              >
                <ShoppingCart size={16} />
                {product.countInStock > 0 ? 'Add to Bag' : 'Out of Stock'}
              </button>
            </div>

            <Link
              to={`/product/${product._id}`}
              onClick={onClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                marginTop: '14px',
                fontSize: '0.84rem',
                color: 'var(--primary-color)',
                fontWeight: 600,
              }}
            >
              View Full Specifications & Reviews <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickViewModal;
