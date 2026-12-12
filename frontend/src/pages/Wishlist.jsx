import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { WishlistContext } from '../context/WishlistContext';
import { CartContext } from '../context/CartContext';
import { ToastContext } from '../context/ToastContext';
import { formatINR } from '../utils/format';
import { Heart, ShoppingBag, Trash2, Star } from 'lucide-react';

const Wishlist = () => {
  const { wishlistItems, removeFromWishlist } = useContext(WishlistContext);
  const { addToCart } = useContext(CartContext);
  const { showToast } = useContext(ToastContext);

  if (wishlistItems.length === 0) {
    return (
      <div className="empty-state" style={{ margin: '64px 0' }}>
        <Heart size={48} style={{ opacity: 0.35, marginBottom: '14px' }} />
        <h2 style={{ marginBottom: '8px' }}>Your Wishlist is Empty</h2>
        <p style={{ marginBottom: '24px' }}>
          Tap the heart icon on any watch to save favorites across sessions.
        </p>
        <Link to="/shop" className="btn">Browse Collection</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: '36px 0 64px' }}>
      <h1 className="font-display" style={{ fontSize: '2.2rem', marginBottom: '4px' }}>Saved Wishlist</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '28px' }}>
        {wishlistItems.length} curated {wishlistItems.length === 1 ? 'timepiece' : 'timepieces'} saved
      </p>

      <div className="product-grid">
        {wishlistItems.map((product) => (
          <div key={product._id} className="product-card">
            <Link to={`/product/${product._id}`} className="product-img-wrapper">
              <img
                src={product.images?.[0] || 'https://placehold.co/400x300?text=Watch'}
                alt={product.name}
                className="product-img"
              />
            </Link>
            <div className="product-info">
              <span className="product-brand">{product.brand}</span>
              <Link to={`/product/${product._id}`}>
                <h3 className="product-title">{product.name}</h3>
              </Link>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0 14px' }}>
                <span className="product-price">{formatINR(product.price)}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.84rem', fontWeight: 600 }}>
                  <Star size={14} fill="var(--primary-color)" stroke="var(--primary-color)" /> {product.rating}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                <button
                  className="btn"
                  style={{ flex: 1 }}
                  disabled={product.countInStock === 0}
                  onClick={() => {
                    addToCart(product, 1, { openDrawer: true });
                    showToast(`${product.name} moved to bag`, 'success');
                  }}
                >
                  <ShoppingBag size={15} /> {product.countInStock > 0 ? 'Add to Bag' : 'Out of Stock'}
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => {
                    removeFromWishlist(product._id);
                    showToast(`Removed ${product.name} from wishlist`, 'info');
                  }}
                  title="Remove"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Wishlist;
