import React, { useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CompareContext } from '../context/CompareContext';
import { Scale, X, ArrowRight } from 'lucide-react';

const CompareBar = () => {
  const { compareItems, removeFromCompare, clearCompare } = useContext(CompareContext);
  const navigate = useNavigate();
  const location = useLocation();

  if (compareItems.length === 0 || location.pathname === '/compare') return null;

  return (
    <div className="compare-bar no-print">
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 700, color: '#e5c158' }}>
        <Scale size={16} /> Compare ({compareItems.length}/3)
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {compareItems.map((item) => (
          <div key={item._id} className="compare-chip">
            <img src={item.images?.[0] || 'https://placehold.co/40x40?text=W'} alt={item.name} />
            <span style={{ maxWidth: '100px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {item.name}
            </span>
            <button
              onClick={() => removeFromCompare(item._id)}
              style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', display: 'flex' }}
              title="Remove"
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
        <button
          onClick={clearCompare}
          style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '0.78rem' }}
        >
          Clear
        </button>
        <button
          className="btn btn-sm"
          disabled={compareItems.length < 2}
          onClick={() => navigate('/compare')}
          title={compareItems.length < 2 ? 'Select at least 2 watches to compare' : 'Compare selected watches'}
        >
          Compare <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};

export default CompareBar;
