import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { WishlistContext } from '../context/WishlistContext';
import { CompareContext } from '../context/CompareContext';
import { ToastContext } from '../context/ToastContext';
import { formatINR, calcDiscountPercent } from '../utils/format';
import { Heart, ShoppingBag, Eye, Scale, Star } from 'lucide-react';

const ProductCard = ({ product, view = 'grid', onQuickView }) => {
  const { addToCart } = useContext(CartContext);
  const { toggleWishlist, isInWishlist } = useContext(WishlistContext);
  const { toggleCompare, isInCompare } = useContext(CompareContext);
  const { showToast } = useContext(ToastContext);

  const wishlisted = isInWishlist(product._id);
  const compared = isInCompare(product._id);
  const discount = calcDiscountPercent(product.price, product.originalPrice);

  const handleAddToCart = () => {
    if (product.countInStock <= 0) return;
    addToCart(product, 1, { openDrawer: true });
    showToast(`${product.name} added to your bag`, 'success');
  };

  const handleWishlist = () => {
    const added = toggleWishlist(product);
    showToast(
      added ? `Saved ${product.name} to wishlist` : `Removed ${product.name} from wishlist`,
      'info'
    );
  };

  const handleCompare = () => {
    const result = toggleCompare(product);
    if (result.action === 'limit') {
      showToast('You can compare up to 3 watches at a time', 'error');
    } else if (result.action === 'added') {
      showToast(`${product.name} added to compare`, 'info');
    }
  };

  return (
    <div className={`product-card ${view === 'list' ? 'product-card--list' : ''}`}>
      <div className="card-badges">
        {discount > 0 && <span className="badge-pill badge-discount">-{discount}%</span>}
        {product.featured && discount === 0 && <span className="badge-pill badge-gold">Curated</span>}
        {product.countInStock === 0 && <span className="badge-pill badge-out">Sold Out</span>}
        {product.countInStock > 0 && product.countInStock <= 3 && (
          <span className="badge-pill badge-low">Only {product.countInStock} left</span>
        )}
      </div>

      <div className="card-overlay-actions">
        <button
          className={`card-action-icon ${wishlisted ? 'card-action-icon--heart-active' : ''}`}
          onClick={handleWishlist}
          title={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
        {onQuickView && (
          <button
            className="card-action-icon"
            onClick={() => onQuickView(product)}
            title="Quick View"
          >
            <Eye size={16} />
          </button>
        )}
        <button
          className={`card-action-icon ${compared ? 'card-action-icon--compare-active' : ''}`}
          onClick={handleCompare}
          title={compared ? 'Remove from comparison' : 'Compare timepiece'}
        >
          <Scale size={15} />
        </button>
      </div>

      <Link to={`/product/${product._id}`} className="product-img-wrapper">
        <img
          src={product.images?.[0] || 'https://placehold.co/400x300?text=Watch'}
          alt={product.name}
          className="product-img"
          loading="lazy"
        />
      </Link>

      <div className="product-info">
        <span className="product-brand">{product.brand}</span>
        <Link to={`/product/${product._id}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>

        <div className="product-spec-line">
          {product.specifications?.movement || product.category}
          {product.specifications?.caseDiameter ? ` · ${product.specifications.caseDiameter}` : ''}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', marginBottom: '14px', gap: '8px' }}>
          <div className="product-price-row">
            <span className="product-price">{formatINR(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="product-original-price">{formatINR(product.originalPrice)}</span>
            )}
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.82rem', fontWeight: 600 }}>
            <Star size={14} fill="var(--primary-color)" stroke="var(--primary-color)" />
            {product.rating}
          </span>
        </div>

        <button
          className="btn"
          style={{ width: '100%' }}
          onClick={handleAddToCart}
          disabled={product.countInStock === 0}
        >
          <ShoppingBag size={15} />
          {product.countInStock > 0 ? 'Add to Bag' : 'Out of Stock'}
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
