import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { CompareContext } from '../context/CompareContext';
import { CartContext } from '../context/CartContext';
import { ToastContext } from '../context/ToastContext';
import { formatINR } from '../utils/format';
import { Scale, ShoppingBag, Trash2, Star, ArrowLeft } from 'lucide-react';

const SPEC_ROWS = [
  { label: 'Brand', get: (p) => p.brand },
  { label: 'Category', get: (p) => p.category },
  { label: 'Price', get: (p) => formatINR(p.price), mono: true },
  { label: 'Rating', get: (p) => `★ ${p.rating} (${p.numReviews} reviews)` },
  { label: 'Availability', get: (p) => (p.countInStock > 0 ? `${p.countInStock} in stock` : 'Out of Stock') },
  { label: 'Movement', get: (p) => p.specifications?.movement || '—' },
  { label: 'Case Diameter', get: (p) => p.specifications?.caseDiameter || '—' },
  { label: 'Case Material', get: (p) => p.specifications?.caseMaterial || '—' },
  { label: 'Strap Material', get: (p) => p.specifications?.strapMaterial || '—' },
  { label: 'Water Resistance', get: (p) => p.specifications?.waterResistance || '—' },
  { label: 'Crystal', get: (p) => p.specifications?.crystal || '—' },
  { label: 'Dial Color', get: (p) => p.specifications?.dialColor || '—' },
  { label: 'Power Reserve', get: (p) => p.specifications?.powerReserve || '—' },
  { label: 'Warranty', get: (p) => p.specifications?.warranty || '—' },
];

const Compare = () => {
  const { compareItems, removeFromCompare, clearCompare } = useContext(CompareContext);
  const { addToCart } = useContext(CartContext);
  const { showToast } = useContext(ToastContext);

  if (compareItems.length === 0) {
    return (
      <div className="empty-state" style={{ margin: '60px auto', maxWidth: '600px' }}>
        <Scale size={48} style={{ opacity: 0.35, marginBottom: '14px' }} />
        <h2 style={{ marginBottom: '8px' }}>No Watches Selected to Compare</h2>
        <p style={{ marginBottom: '22px' }}>
          Click the balance scale icon on any 2 or 3 watch cards in the shop to compare specifications side by side.
        </p>
        <Link to="/shop" className="btn">Browse Watches</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: '36px 0 60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div>
          <Link to="/shop" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <ArrowLeft size={14} /> Back to Collection
          </Link>
          <h1 className="font-display" style={{ fontSize: '2.2rem', margin: 0 }}>
            Timepiece Comparison
          </h1>
        </div>
        <button className="btn btn-outline btn-sm" onClick={clearCompare}>
          Clear All
        </button>
      </div>

      <div className="table-wrap" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '14px' }}>
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: '190px' }}>Specification</th>
              {compareItems.map((p) => (
                <th key={p._id} style={{ minWidth: '230px', textTransform: 'none' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '6px 0' }}>
                    <div style={{ background: '#fff', borderRadius: '10px', padding: '12px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                      <img
                        src={p.images?.[0] || 'https://placehold.co/200x200?text=Watch'}
                        alt={p.name}
                        style={{ height: '140px', width: '100%', objectFit: 'contain' }}
                      />
                    </div>
                    <Link to={`/product/${p._id}`} style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      {p.name}
                    </Link>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn btn-sm"
                        style={{ flex: 1 }}
                        disabled={p.countInStock === 0}
                        onClick={() => {
                          addToCart(p, 1, { openDrawer: true });
                          showToast(`${p.name} added to bag`, 'success');
                        }}
                      >
                        <ShoppingBag size={14} /> Add
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => removeFromCompare(p._id)}
                        title="Remove"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SPEC_ROWS.map((row) => (
              <tr key={row.label}>
                <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>{row.label}</td>
                {compareItems.map((p) => (
                  <td key={p._id} className={row.mono ? 'font-mono' : ''} style={{ fontWeight: row.mono ? 700 : 500 }}>
                    {row.label === 'Rating' ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Star size={14} fill="var(--primary-color)" stroke="var(--primary-color)" />
                        {p.rating} ({p.numReviews})
                      </span>
                    ) : (
                      row.get(p)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Compare;
