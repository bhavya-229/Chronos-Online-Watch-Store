import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Watch, MapPin, Phone, Mail, ArrowRight } from 'lucide-react';
import { ToastContext } from '../context/ToastContext';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useContext(ToastContext);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Subscribed to Chronos Collector Circle!', 'success');
        setEmail('');
      } else {
        showToast(data.message || 'Please enter a valid email', 'error');
      }
    } catch {
      showToast('Unable to subscribe right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="footer-shell no-print">
      <div className="container" style={{ padding: '52px 24px 26px' }}>
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Watch size={20} style={{ color: 'var(--primary-color)' }} />
              <span style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary-color)', letterSpacing: '3px' }}>
                CHRONOS
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', lineHeight: '1.7', maxWidth: '270px', marginBottom: '16px' }}>
              Curated luxury, mechanical, and smart timepieces. Every watch undergoes 14-point authentication before dispatch.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={14} style={{ color: 'var(--primary-color)' }} /> College Road, Nadiad, Gujarat 387001
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Phone size={14} style={{ color: 'var(--primary-color)' }} /> +91 98765 43210
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={14} style={{ color: 'var(--primary-color)' }} /> support@chronoswatches.in
              </span>
            </div>
          </div>

          <div>
            <h5 style={{ marginBottom: '16px', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Collections
            </h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Link to="/shop?category=Luxury" className="footer-link">Luxury Haute Horlogerie</Link>
              <Link to="/shop?category=Mechanical" className="footer-link">Mechanical & Automatic</Link>
              <Link to="/shop?category=Smart" className="footer-link">Smart & GPS</Link>
              <Link to="/shop?category=For%20Him" className="footer-link">Men's Timepieces</Link>
              <Link to="/shop?category=For%20Her" className="footer-link">Women's Timepieces</Link>
            </div>
          </div>

          <div>
            <h5 style={{ marginBottom: '16px', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Client Services
            </h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Link to="/dashboard" className="footer-link">Track Orders</Link>
              <Link to="/wishlist" className="footer-link">Saved Wishlist</Link>
              <Link to="/compare" className="footer-link">Compare Watches</Link>
              <Link to="/about" className="footer-link">Our Heritage</Link>
              <Link to="/contact" className="footer-link">Concierge Support</Link>
            </div>
          </div>

          <div>
            <h5 style={{ marginBottom: '10px', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Collector Circle
            </h5>
            <p style={{ fontSize: '0.84rem', lineHeight: '1.6', marginBottom: '14px' }}>
              Receive private access to limited-edition drops, horology notes, and welcome voucher{' '}
              <strong style={{ color: 'var(--primary-color)' }}>WELCOME500</strong>.
            </p>
            <form onSubmit={handleSubscribe} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="email"
                className="form-control"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ padding: '9px 12px' }}
              />
              <button type="submit" className="btn" disabled={submitting} aria-label="Subscribe">
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border-color)',
            marginTop: '36px',
            paddingTop: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '0.8rem',
          }}
        >
          <p>&copy; {new Date().getFullYear()} CHRONOS Horology Pvt. Ltd. All rights reserved.</p>
          <p>Insured Pan-India Delivery · Certified Authenticity</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
