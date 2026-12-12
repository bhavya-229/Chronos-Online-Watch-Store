import React, { useEffect, useState, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { WishlistContext } from '../context/WishlistContext';
import { CompareContext } from '../context/CompareContext';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';
import WristFitVisualizer from '../components/WristFitVisualizer';
import { formatINR, formatDate, calcDiscountPercent } from '../utils/format';
import { usePageTitle } from '../utils/seo';
import {
  Heart,
  ShoppingBag,
  ArrowLeft,
  Star,
  Truck,
  ShieldCheck,
  Scale,
  Plus,
  Minus,
  CheckCircle2,
  Trash2,
  Bell,
} from 'lucide-react';

const ProductDetails = () => {
  const { id } = useParams();
  const { addToCart } = useContext(CartContext);
  const { toggleWishlist, isInWishlist } = useContext(WishlistContext);
  const { toggleCompare, isInCompare } = useContext(CompareContext);
  const { user, token } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);

  const [product, setProduct] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [related, setRelated] = useState([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  const [pinCode, setPinCode] = useState('');
  const [deliveryEstimate, setDeliveryEstimate] = useState('');

  const [alertEmail, setAlertEmail] = useState(user?.email || '');
  const [alertSubscribed, setAlertSubscribed] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  usePageTitle(product ? `${product.brand} ${product.name}` : 'Timepiece Details', product?.description);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const [prodRes, relRes] = await Promise.all([
        fetch(`/api/products/${id}`),
        fetch(`/api/products/${id}/related`),
      ]);
      if (prodRes.ok) {
        const prodData = await prodRes.json();
        setProduct(prodData);
        setSelectedImage(0);
        setQty(1);
        setAlertSubscribed(false);
        if (Array.isArray(prodData.variants) && prodData.variants.length > 0) {
          const inStockVar = prodData.variants.find((v) => v.countInStock > 0) || prodData.variants[0];
          setSelectedVariantId(inStockVar._id);
        } else {
          setSelectedVariantId('');
        }
      } else {
        setProduct(null);
      }
      if (relRes.ok) {
        const relData = await relRes.json();
        setRelated(Array.isArray(relData) ? relData : []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  useEffect(() => {
    if (user?.email && !alertEmail) setAlertEmail(user.email);
  }, [user, alertEmail]);

  const checkDelivery = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinCode.trim())) {
      showToast('Enter a valid 6-digit Indian PIN code', 'error');
      return;
    }
    const arrival = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
    });
    setDeliveryEstimate(`Insured express arrival by ${arrival} to PIN ${pinCode.trim()}`);
  };

  const handleStockAlert = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product._id, email: alertEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setAlertSubscribed(true);
        showToast(data.message, 'success');
      } else {
        showToast(data.message || 'Could not register stock alert', 'error');
      }
    } catch {
      showToast('Network error subscribing to alert', 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setProduct(data);
        setReviewTitle('');
        setReviewComment('');
        setReviewRating(5);
        showToast('Thank you! Your review has been published.', 'success');
      } else {
        showToast(data.message || 'Could not submit review', 'error');
      }
    } catch {
      showToast('Network error submitting review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      const res = await fetch(`/api/products/${id}/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setProduct(await res.json());
        showToast('Review deleted', 'info');
      }
    } catch {
      showToast('Failed to delete review', 'error');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '48px 0' }}>
        <div className="skeleton-card" style={{ height: '420px' }} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="empty-state" style={{ margin: '60px 0' }}>
        <h2>Timepiece Not Found</h2>
        <p style={{ margin: '8px 0 20px' }}>The requested watch could not be located.</p>
        <Link to="/shop" className="btn">Back to Collection</Link>
      </div>
    );
  }

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const activeVariant = variants.find((v) => v._id === selectedVariantId) || null;
  const activePrice = activeVariant ? activeVariant.price : product.price;
  const activeStock = activeVariant ? activeVariant.countInStock : product.countInStock;
  const activeSku = activeVariant?.sku || product.sku;

  const images = product.images?.length ? product.images : ['https://placehold.co/500x500?text=Watch'];
  const wishlisted = isInWishlist(product._id);
  const compared = isInCompare(product._id);
  const discount = calcDiscountPercent(activePrice, product.originalPrice);
  const specs = product.specifications || {};
  const reviews = product.reviews || [];

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => Math.round(r.rating) === star).length,
  }));

  const specEntries = [
    { label: 'Movement', value: specs.movement || 'Automatic' },
    { label: 'Case Diameter', value: activeVariant?.caseSize || specs.caseDiameter || '40 mm' },
    { label: 'Case Material', value: specs.caseMaterial || 'Stainless Steel' },
    { label: 'Strap Material', value: activeVariant?.strap || specs.strapMaterial || 'Stainless Steel' },
    { label: 'Water Resistance', value: specs.waterResistance || '100m' },
    { label: 'Crystal', value: specs.crystal || 'Sapphire Crystal' },
    { label: 'Dial Color', value: activeVariant?.dialColor || specs.dialColor || 'Black' },
    { label: 'Power Reserve', value: specs.powerReserve || '42 Hours' },
    { label: 'Warranty', value: specs.warranty || '2 Years International' },
    { label: 'Category', value: product.category },
  ];

  return (
    <div style={{ padding: '32px 0 64px' }}>
      <Link to="/shop" className="btn btn-outline btn-sm" style={{ marginBottom: '24px' }}>
        <ArrowLeft size={15} /> Back to Collection
      </Link>

      <div className="pd-grid">
        {/* Left: Image Stage & Wrist Fit */}
        <div>
          <div className="product-detail-img-box">
            {discount > 0 && (
              <span className="badge-pill badge-discount" style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 2 }}>
                Save {discount}%
              </span>
            )}
            <img
              src={activeVariant?.image || images[selectedImage] || images[0]}
              alt={product.name}
              className="product-detail-img"
            />
          </div>
          {images.length > 1 && (
            <div className="pd-thumbs">
              {images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={`${product.name} view ${i + 1}`}
                  className={`pd-thumb ${selectedImage === i ? 'pd-thumb--active' : ''}`}
                  onClick={() => setSelectedImage(i)}
                />
              ))}
            </div>
          )}

          <WristFitVisualizer
            caseDiameter={activeVariant?.caseSize || specs.caseDiameter || '40 mm'}
            dialColor={activeVariant?.dialColor || specs.dialColor || 'Black'}
          />
        </div>

        {/* Right: Info, Variants & Actions */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', color: 'var(--primary-color)' }}>
              {product.brand}
            </span>
            {activeSku && (
              <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                REF: {activeSku}
              </span>
            )}
          </div>

          <h1 className="font-display" style={{ fontSize: '2.4rem', margin: '8px 0 10px', lineHeight: 1.12 }}>
            {product.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '3px' }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={16}
                  fill={s <= Math.round(product.rating) ? 'var(--primary-color)' : 'none'}
                  stroke="var(--primary-color)"
                />
              ))}
            </div>
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{product.rating}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              ({product.numReviews} {product.numReviews === 1 ? 'review' : 'reviews'})
            </span>
            <span style={{ color: 'var(--border-color)' }}>|</span>
            <span
              style={{
                fontSize: '0.84rem',
                fontWeight: 700,
                color: activeStock > 0 ? 'var(--success-color)' : 'var(--danger-color)',
              }}
            >
              {activeStock === 0
                ? 'Currently Out of Stock'
                : activeStock <= 3
                ? `Hurry — Only ${activeStock} remaining`
                : `In Stock (${activeStock} available)`}
            </span>
          </div>

          <div className="product-price-row" style={{ marginBottom: '18px' }}>
            <span className="product-price" style={{ fontSize: '2rem', color: 'var(--primary-color)' }}>
              {formatINR(activePrice)}
            </span>
            {product.originalPrice > activePrice && (
              <span className="product-original-price" style={{ fontSize: '1.1rem' }}>
                {formatINR(product.originalPrice)}
              </span>
            )}
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Inclusive of all taxes</span>
          </div>

          <p style={{ color: 'var(--text-muted)', lineHeight: 1.8, marginBottom: '20px' }}>
            {product.description}
          </p>

          {/* Variants Selector */}
          {variants.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '8px' }}>
                Select Configuration
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {variants.map((v) => {
                  const selected = v._id === activeVariant?._id;
                  return (
                    <button
                      key={v._id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(v._id);
                        setQty(1);
                      }}
                      style={{
                        padding: '9px 14px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        background: selected ? 'var(--primary-soft)' : 'var(--card-bg)',
                        border: `1.5px solid ${selected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                        color: selected ? 'var(--primary-color)' : 'var(--text-main)',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                      }}
                    >
                      {v.label} · <span className="font-mono">{formatINR(v.price)}</span>
                      {v.countInStock === 0 && ' (Sold Out)'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Row OR Back-in-Stock Waitlist */}
          {activeStock > 0 ? (
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '22px' }}>
              <div className="qty-stepper">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
                  <Minus size={15} />
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(activeStock, q + 1))}
                  disabled={qty >= activeStock}
                >
                  <Plus size={15} />
                </button>
              </div>

              <button
                className="btn btn-lg"
                style={{ flex: 1, minWidth: '180px' }}
                onClick={() => {
                  addToCart(product, qty, { openDrawer: true, variant: activeVariant });
                  showToast(`${product.name} added to your bag`, 'success');
                }}
              >
                <ShoppingBag size={18} /> Add to Bag
              </button>

              <button
                className={`btn btn-outline ${wishlisted ? 'btn-gold-outline' : ''}`}
                onClick={() => {
                  const added = toggleWishlist(product);
                  showToast(added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
                }}
                title="Wishlist"
              >
                <Heart size={18} fill={wishlisted ? 'var(--primary-color)' : 'none'} />
              </button>

              <button
                className={`btn btn-outline ${compared ? 'btn-gold-outline' : ''}`}
                onClick={() => {
                  const res = toggleCompare(product);
                  if (res.action === 'limit') showToast('Max 3 watches can be compared', 'error');
                  else showToast(res.action === 'added' ? 'Added to comparison' : 'Removed from comparison', 'info');
                }}
                title="Compare"
              >
                <Scale size={18} />
              </button>
            </div>
          ) : (
            <div
              style={{
                background: 'var(--primary-soft)',
                border: '1px solid var(--primary-border)',
                borderRadius: '12px',
                padding: '18px',
                marginBottom: '22px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '6px', color: 'var(--primary-color)' }}>
                <Bell size={17} /> Notify Me When Restocked
              </div>
              {alertSubscribed ? (
                <p style={{ fontSize: '0.86rem', color: 'var(--success-color)', fontWeight: 600 }}>
                  ✓ You are on the priority waitlist ({alertEmail}). We'll notify you the moment this piece arrives.
                </p>
              ) : (
                <form onSubmit={handleStockAlert} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="Enter your email for restock alert"
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    required
                    style={{ flex: 1, minWidth: '200px' }}
                  />
                  <button type="submit" className="btn">Notify Me</button>
                </form>
              )}
            </div>
          )}

          {/* Delivery PIN Estimator */}
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '14px 16px', marginBottom: '22px' }}>
            <form onSubmit={checkDelivery} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <Truck size={18} style={{ color: 'var(--primary-color)', flexShrink: 0 }} />
              <input
                type="text"
                className="form-control"
                placeholder="Enter 6-digit PIN code for delivery date"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                style={{ padding: '7px 10px', fontSize: '0.84rem' }}
              />
              <button type="submit" className="btn btn-outline btn-sm">Check</button>
            </form>
            {deliveryEstimate ? (
              <div style={{ fontSize: '0.8rem', color: 'var(--success-color)', fontWeight: 600, marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={14} /> {deliveryEstimate}
              </div>
            ) : (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '7px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={14} style={{ color: 'var(--primary-color)' }} />
                Free insured delivery on orders above ₹10,000 · Official Box &amp; Papers
              </div>
            )}
          </div>

          {/* Technical Specifications */}
          <h3 style={{ fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '10px' }}>
            Horological Specifications
          </h3>
          <div className="specs-grid">
            {specEntries.map((sp) => (
              <div key={sp.label} className="spec-item">
                <span className="spec-label">{sp.label}</span>
                <span className="spec-val">{sp.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="reviews-layout">
        <div>
          <h2 className="font-display" style={{ fontSize: '1.9rem', marginBottom: '8px' }}>
            Collector Reviews
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
            <span style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--primary-color)' }}>
              {product.rating}
            </span>
            <div>
              <div style={{ display: 'flex', gap: '3px' }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} size={15} fill={s <= Math.round(product.rating) ? 'var(--primary-color)' : 'none'} stroke="var(--primary-color)" />
                ))}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Based on {reviews.length} written {reviews.length === 1 ? 'review' : 'reviews'}
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px', marginBottom: '22px' }}>
            {ratingCounts.map(({ star, count }) => {
              const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
              return (
                <div key={star} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', fontSize: '0.82rem' }}>
                  <span style={{ width: '32px' }}>{star} ★</span>
                  <div style={{ flex: 1, height: '7px', background: 'var(--surface-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--primary-color)' }} />
                  </div>
                  <span className="font-mono" style={{ width: '24px', textAlign: 'right', color: 'var(--text-muted)' }}>{count}</span>
                </div>
              );
            })}
          </div>

          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '20px' }}>
            <h4 style={{ marginBottom: '12px' }}>Write a Review</h4>
            {user ? (
              <form onSubmit={handleReviewSubmit}>
                <div className="form-group">
                  <label>Rating</label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewRating(s)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
                      >
                        <Star
                          size={22}
                          fill={s <= reviewRating ? 'var(--primary-color)' : 'none'}
                          stroke="var(--primary-color)"
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label>Headline</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Remarkable finishing"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Your Experience</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Share wrist feel, accuracy, and packaging..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn" style={{ width: '100%' }} disabled={submittingReview}>
                  {submittingReview ? 'Publishing...' : 'Publish Review'}
                </button>
              </form>
            ) : (
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                Please <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>Sign In</Link> to share your review.
              </p>
            )}
          </div>
        </div>

        <div>
          {reviews.length === 0 ? (
            <div className="empty-state" style={{ padding: '44px 20px' }}>
              <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>No written reviews yet</p>
              <p style={{ fontSize: '0.88rem' }}>Be the first collector to review the {product.name}.</p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="review-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong>{rev.name}</strong>
                      {rev.verifiedPurchase && (
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--success-color)', background: 'rgba(5,150,105,0.12)', padding: '2px 8px', borderRadius: '999px' }}>
                          ✓ Verified Buyer
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {formatDate(rev.createdAt)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '2px' }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} size={14} fill={s <= rev.rating ? 'var(--primary-color)' : 'none'} stroke="var(--primary-color)" />
                      ))}
                    </div>
                    {(user?._id === rev.user || user?.role === 'admin') && (
                      <button
                        onClick={() => handleDeleteReview(rev._id)}
                        style={{ background: 'none', border: 'none', color: 'var(--danger-color)', cursor: 'pointer' }}
                        title="Delete review"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                {rev.title && <div style={{ fontWeight: 700, marginBottom: '4px' }}>{rev.title}</div>}
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.65 }}>{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section style={{ marginTop: '60px' }}>
          <h2 className="font-display" style={{ fontSize: '2rem', marginBottom: '22px' }}>
            Similar Timepieces You May Admire
          </h2>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetails;
