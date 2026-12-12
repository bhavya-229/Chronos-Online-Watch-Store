import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import QuickViewModal from '../components/QuickViewModal';
import { formatINR } from '../utils/format';
import { usePageTitle } from '../utils/seo';
import {
  ShieldCheck,
  Truck,
  Award,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Watch,
  Star,
} from 'lucide-react';

const CATEGORY_META = {
  Luxury: {
    subtitle: 'Haute Horlogerie & Grail Pieces',
    thumb: '/watch-img/Audemars Piguet Royal Oak.jpg',
  },
  Mechanical: {
    subtitle: 'Automatic & Hand-Wound Calibres',
    thumb: '/watch-img/Omega Speedmaster Professional.jpg',
  },
  Smart: {
    subtitle: 'Titanium GPS & Health Tech',
    thumb: '/watch-img/Apple Watch Ultra 2.jpg',
  },
  'For Him': {
    subtitle: 'Divers, Chronographs & Icons',
    thumb: '/watch-img/Rolex Submariner Date.png',
  },
  'For Her': {
    subtitle: 'Sculptural Dress & Diamond Sets',
    thumb: '/watch-img/Cartier Tank Solo.jpg',
  },
  'For Kids': {
    subtitle: 'Rugged, Playful & Swim-Ready',
    thumb: '/watch-img/Casio Baby-G BGA-280.jpg',
  },
};

const Home = () => {
  usePageTitle('Luxury Horology & Fine Timepieces', 'Explore Swiss mechanical, luxury, and smart watches authenticated by Chronos.');
  const [featured, setFeatured] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [facets, setFacets] = useState({ categories: [], brands: [] });
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [featRes, topRes, facetRes] = await Promise.all([
          fetch('/api/products?featured=true&limit=4'),
          fetch('/api/products?sort=rating&limit=8'),
          fetch('/api/products/filters'),
        ]);
        const [featData, topData, facetData] = await Promise.all([
          featRes.json(),
          topRes.json(),
          facetRes.json(),
        ]);
        setFeatured(Array.isArray(featData) ? featData : []);
        setTopRated(Array.isArray(topData) ? topData : []);
        if (facetData && facetData.categories) setFacets(facetData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  const spotlight = featured[0] || topRated[0];

  return (
    <div style={{ paddingBottom: '20px' }}>
      {/* Split Asymmetric Luxury Hero */}
      <section className="hero-split">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="hero-eyebrow">
            <Sparkles size={13} /> Curated Horology Boutique
          </div>
          <h1 className="hero-title">
            Precision Crafted for <span>Every Moment</span>
          </h1>
          <p className="hero-sub">
            Discover Swiss mechanical masterpieces, iconic dive watches, and titanium smart wearables — authenticated in-house and delivered insured across India.
          </p>
          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
            <Link to="/shop" className="btn btn-lg">
              Explore Collection <ArrowRight size={18} />
            </Link>
            <Link
              to="/finder"
              className="btn btn-lg"
              style={{
                background: 'rgba(255,255,255,0.08)',
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.22)',
              }}
            >
              Watch Finder Quiz
            </Link>
          </div>
        </div>

        {spotlight && (
          <Link to={`/product/${spotlight._id}`} className="hero-spotlight-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '1.5px', color: '#e5c158', fontWeight: 700 }}>
                Spotlight Timepiece
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', color: '#fff' }}>
                <Star size={13} fill="#e5c158" stroke="#e5c158" /> {spotlight.rating}
              </span>
            </div>
            <div className="hero-spotlight-img-wrap">
              <img src={spotlight.images?.[0]} alt={spotlight.name} />
            </div>
            <div style={{ fontSize: '0.72rem', color: '#e5c158', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>
              {spotlight.brand}
            </div>
            <div style={{ fontSize: '1.08rem', fontWeight: 700, color: '#fff', margin: '3px 0 8px' }}>
              {spotlight.name}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="font-mono" style={{ fontWeight: 700, color: '#e5c158' }}>
                {formatINR(spotlight.price)}
              </span>
              <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.75)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                Inspect <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        )}
      </section>

      {/* Trust & Guarantee Strip */}
      <section className="trust-strip">
        <div className="trust-item">
          <div className="trust-icon"><ShieldCheck size={20} /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>100% Authentic</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>14-point horologist inspection</div>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon"><Truck size={20} /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Insured Delivery</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Free shipping over ₹10,000</div>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon"><Award size={20} /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Maison Warranty</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Up to 8 years official coverage</div>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon"><RotateCcw size={20} /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>7-Day Returns</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Unworn, sealed timepiece guarantee</div>
          </div>
        </div>
      </section>

      {/* Shop by Category Bento */}
      <section style={{ marginBottom: '56px' }}>
        <div className="section-header">
          <div>
            <span className="section-kicker">Browse By Style</span>
            <h2 className="section-title">Curated Categories</h2>
          </div>
          <Link to="/shop" className="btn btn-outline btn-sm">
            View Full Catalogue <ArrowRight size={14} />
          </Link>
        </div>

        <div className="category-bento">
          {(facets.categories.length > 0
            ? facets.categories
            : Object.keys(CATEGORY_META).map((name) => ({ name, count: 0 }))
          ).map((cat) => {
            const meta = CATEGORY_META[cat.name] || {
              subtitle: 'Explore Timepieces',
              thumb: '/watch-img/Seiko Presage Cocktail Time.jpg',
            };
            return (
              <Link
                key={cat.name}
                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="category-tile"
              >
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    {cat.count ? `${cat.count} Watches` : 'Collection'}
                  </span>
                  <h3 style={{ fontSize: '1.15rem', margin: '4px 0' }}>{cat.name}</h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{meta.subtitle}</p>
                </div>
                <img src={meta.thumb} alt={cat.name} className="category-tile-thumb" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured / Curated Collection */}
      <section style={{ marginBottom: '64px' }}>
        <div className="section-header">
          <div>
            <span className="section-kicker">Editor's Picks</span>
            <h2 className="section-title">Curated Icons</h2>
          </div>
          <Link to="/shop?sort=featured" className="btn btn-outline btn-sm">
            Explore All <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="loading-grid">
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton-card" />)}
          </div>
        ) : (
          <div className="product-grid">
            {(featured.length > 0 ? featured : topRated.slice(0, 4)).map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* Prestigious Brands Explorer */}
      {facets.brands.length > 0 && (
        <section>
          <div style={{ textAlign: 'center', marginBottom: '18px' }}>
            <span className="section-kicker">Authorized Houses</span>
            <h2 className="section-title">Explore By Maison & Brand</h2>
          </div>
          <div className="brands-ribbon">
            {facets.brands.map((b) => (
              <Link
                key={b.name}
                to={`/shop?brand=${encodeURIComponent(b.name)}`}
                className="brand-chip"
              >
                {b.name} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({b.count})</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Highest Rated Collection */}
      {!loading && topRated.length > 0 && (
        <section style={{ marginBottom: '48px' }}>
          <div className="section-header">
            <div>
              <span className="section-kicker">Collector Favorites</span>
              <h2 className="section-title">Highest Rated Timepieces</h2>
            </div>
            <Link to="/shop?sort=rating" className="btn btn-outline btn-sm">
              See Top Rated <ArrowRight size={14} />
            </Link>
          </div>
          <div className="product-grid">
            {topRated.slice(0, 4).map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        </section>
      )}

      {/* Editorial Craftsmanship Banner */}
      <section className="editorial-banner">
        <div>
          <span className="hero-eyebrow" style={{ marginBottom: '12px' }}>
            <Watch size={13} /> Compare & Decide
          </span>
          <h2 className="font-display" style={{ fontSize: '2.3rem', color: '#fff', marginBottom: '12px', lineHeight: 1.15 }}>
            Compare Movements, Case Sizes & Specs Side by Side
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.7, maxWidth: '540px', marginBottom: '22px' }}>
            Torn between an Omega Moonwatch, a Rolex Submariner, or a Tudor Black Bay? Use the scale icon on any watch card to compare up to 3 timepieces specification-by-specification.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/shop" className="btn">Start Comparing</Link>
            <Link to="/about" className="btn btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.28)' }}>
              Read Our Story
            </Link>
          </div>
        </div>
        <div
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(212,175,55,0.25)',
            borderRadius: '14px',
            padding: '24px',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#e5c158', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '12px' }}>
            Active Collector Vouchers
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.88rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>
              <code style={{ color: '#e5c158', fontWeight: 700 }}>CHRONOS10</code>
              <span style={{ color: 'rgba(255,255,255,0.78)' }}>10% Off (Orders ≥ ₹10,000)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>
              <code style={{ color: '#e5c158', fontWeight: 700 }}>LUXURY5000</code>
              <span style={{ color: 'rgba(255,255,255,0.78)' }}>₹5,000 Off (Orders ≥ ₹50,000)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <code style={{ color: '#e5c158', fontWeight: 700 }}>WELCOME500</code>
              <span style={{ color: 'rgba(255,255,255,0.78)' }}>₹500 Off (Orders ≥ ₹3,000)</span>
            </div>
          </div>
        </div>
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default Home;
