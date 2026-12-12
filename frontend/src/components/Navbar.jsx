import React, { useContext, useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import { WishlistContext } from '../context/WishlistContext';
import { ThemeContext } from '../context/ThemeContext';
import { formatINR } from '../utils/format';
import {
  ShoppingBag,
  Heart,
  User,
  LogOut,
  Watch,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';

const DEFAULT_CATEGORIES = ['Luxury', 'Mechanical', 'Smart', 'For Him', 'For Her', 'For Kids'];

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { totalItems, openDrawer } = useContext(CartContext);
  const { wishlistItems } = useContext(WishlistContext);
  const { theme, toggleTheme } = useContext(ThemeContext);

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState(DEFAULT_CATEGORIES.map((name) => ({ name })));
  const [searchText, setSearchText] = useState(searchParams.get('search') || '');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchWrapRef = useRef(null);

  useEffect(() => {
    setSearchText(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await fetch('/api/categories');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const order = ['Luxury', 'Mechanical', 'Smart', 'For Him', 'For Her', 'For Kids'];
            const sorted = [...data].sort((a, b) => {
              const ia = order.indexOf(a.name);
              const ib = order.indexOf(b.name);
              return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
            });
            setCategories(sorted);
          }
        }
      } catch {
        // fallback to default list
      }
    };
    loadCategories();
  }, []);

  // Debounced live search suggestions
  useEffect(() => {
    const q = searchText.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(q)}&limit=5`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(Array.isArray(data) ? data.slice(0, 5) : []);
        }
      } catch {
        setSuggestions([]);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const isShopPage = location.pathname === '/shop';
  const activeCategory = isShopPage ? searchParams.get('category') || '' : '';

  const handleCategoryClick = (catName) => {
    setMobileMenuOpen(false);
    if (catName === activeCategory) {
      navigate('/shop');
    } else {
      navigate(`/shop?category=${encodeURIComponent(catName)}`);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    setMobileMenuOpen(false);
    const q = searchText.trim();
    if (q) {
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  return (
    <>
      <div className="promo-ribbon no-print">
        Insured Pan-India Delivery on Orders Above ₹10,000 · Use code{' '}
        <strong>CHRONOS10</strong> for 10% off your timepiece
      </div>

      <nav className="navbar no-print">
        <div className="nav-inner container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              className="nav-icon-btn nav-mobile-toggle"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/" className="navbar-brand">
              <Watch size={21} />
              CHRONOS
            </Link>
          </div>

          <div className="nav-categories">
            <button
              className={`nav-cat-btn ${isShopPage && !activeCategory ? 'nav-cat-btn--active' : ''}`}
              onClick={() => navigate('/shop')}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                className={`nav-cat-btn ${activeCategory === cat.name ? 'nav-cat-btn--active' : ''}`}
                onClick={() => handleCategoryClick(cat.name)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="nav-search-wrap" ref={searchWrapRef}>
            <form onSubmit={handleSearchSubmit} className="nav-search-input-box">
              <Search size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <input
                type="text"
                className="nav-search-input"
                placeholder="Search Rolex, diver, titanium..."
                value={searchText}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setShowSuggestions(true);
                }}
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchText('');
                    setSuggestions([]);
                    if (isShopPage && searchParams.get('search')) navigate('/shop');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    display: 'flex',
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div className="nav-search-results">
                {suggestions.map((item) => (
                  <div
                    key={item._id}
                    className="nav-search-item"
                    onClick={() => {
                      setShowSuggestions(false);
                      navigate(`/product/${item._id}`);
                    }}
                  >
                    <img
                      src={item.images?.[0] || 'https://placehold.co/60x60?text=Watch'}
                      alt={item.name}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--primary-color)', fontWeight: 700, textTransform: 'uppercase' }}>
                        {item.brand}
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </div>
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                      {formatINR(item.price)}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  style={{
                    width: '100%',
                    padding: '10px',
                    background: 'var(--surface-subtle)',
                    border: 'none',
                    color: 'var(--primary-color)',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  View all results for "{searchText}" →
                </button>
              </div>
            )}
          </div>

          <div className="nav-actions">
            <Link to="/finder" className="nav-icon-btn nav-text-link" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
              Finder
            </Link>
            <Link to="/about" className="nav-icon-btn nav-text-link">
              About
            </Link>
            <Link to="/contact" className="nav-icon-btn nav-text-link">
              Contact
            </Link>

            <button
              className="nav-icon-btn"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to Midnight Mode' : 'Switch to Atelier Light Mode'}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            <Link to="/wishlist" className="nav-icon-btn" title="Wishlist">
              <Heart size={19} />
              {wishlistItems.length > 0 && <span className="nav-badge">{wishlistItems.length}</span>}
            </Link>

            <button className="nav-icon-btn" onClick={openDrawer} title="Shopping Bag">
              <ShoppingBag size={19} />
              {totalItems > 0 && <span className="nav-badge">{totalItems}</span>}
            </button>

            {user ? (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  className="nav-icon-btn"
                  title={user.role === 'admin' ? 'Admin Console' : 'My Account'}
                >
                  {user.role === 'admin' ? <ShieldCheck size={18} style={{ color: 'var(--primary-color)' }} /> : <User size={18} />}
                  <span className="nav-username">{user.name?.split(' ')[0]}</span>
                </Link>
                <button onClick={handleLogout} className="nav-icon-btn nav-logout" title="Logout">
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Link to="/login" className="nav-signin-btn">
                Sign In
              </Link>
            )}
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="mobile-drawer">
            <form onSubmit={handleSearchSubmit} className="nav-search-input-box" style={{ marginBottom: '14px' }}>
              <Search size={15} style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="nav-search-input"
                placeholder="Search watches, brands..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </form>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
              <button
                className={`nav-cat-btn ${isShopPage && !activeCategory ? 'nav-cat-btn--active' : ''}`}
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/shop');
                }}
              >
                All Watches
              </button>
              {categories.map((c) => (
                <button
                  key={c.name}
                  className={`nav-cat-btn ${activeCategory === c.name ? 'nav-cat-btn--active' : ''}`}
                  onClick={() => handleCategoryClick(c.name)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '16px', fontSize: '0.88rem', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
              <Link to="/finder" onClick={() => setMobileMenuOpen(false)}>Watch Finder</Link>
              <Link to="/about" onClick={() => setMobileMenuOpen(false)}>About</Link>
              <Link to="/contact" onClick={() => setMobileMenuOpen(false)}>Contact</Link>
              <Link to="/compare" onClick={() => setMobileMenuOpen(false)}>Compare</Link>
              <Link to="/cart" onClick={() => setMobileMenuOpen(false)}>Full Cart</Link>
            </div>
          </div>
        )}
      </nav>
    </>
  );
};

export default Navbar;
