import React from 'react';
import { Link } from 'react-router-dom';
import { Watch, Award, Users, MapPin, ShieldCheck, Zap, Heart } from 'lucide-react';

const VALUES = [
  { icon: Award, title: 'Craftsmanship', desc: 'Every watch we carry is hand-selected for movement precision, finishing, and horological heritage.' },
  { icon: ShieldCheck, title: '14-Point Authentication', desc: 'Every mechanical and luxury timepiece undergoes serial, movement, and pressure testing prior to dispatch.' },
  { icon: Users, title: 'Collector Community', desc: 'More than a storefront — a curated home for first-time buyers and seasoned horology collectors alike.' },
  { icon: Zap, title: 'Modern Innovation', desc: 'From Geneva Seal manual calibres to aerospace-grade titanium smartwatches built for extreme endurance.' },
  { icon: Heart, title: 'Transparent Pricing', desc: 'Clear INR pricing, verified warranty coverage, and zero hidden concierge fees.' },
  { icon: MapPin, title: 'Indian Roots, Global Houses', desc: 'Headquartered in Gujarat, delivering insured luxury across every PIN code in India.' },
];

const About = () => {
  return (
    <div style={{ paddingBottom: '60px' }}>
      <div className="about-hero">
        <div style={{ maxWidth: '680px', margin: '0 auto' }}>
          <div className="hero-eyebrow">
            <Watch size={14} /> Est. 2018 · Chronos Horology
          </div>
          <h1 className="about-hero-title">
            Timeless Elegance, Modern Precision
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.72)', fontSize: '1.02rem', lineHeight: 1.75, marginBottom: '26px' }}>
            At CHRONOS, a watch is more than an instrument of time — it is a statement of engineering, heritage, and personal milestones.
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/shop" className="btn btn-lg">Explore Collection</Link>
            <Link to="/contact" className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}>
              Contact Concierge
            </Link>
          </div>
        </div>
      </div>

      <div className="about-stats-strip">
        {[
          { num: '39+', label: 'Curated Flagship Models' },
          { num: '25+', label: 'Global Watch Maisons' },
          { num: '14-Pt', label: 'Authenticity Inspection' },
          { num: '100%', label: 'Insured Pan-India Delivery' },
        ].map((s) => (
          <div key={s.label} className="about-stat-item">
            <span className="about-stat-num">{s.num}</span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{s.label}</span>
          </div>
        ))}
      </div>

      <section style={{ marginBottom: '48px' }}>
        <span className="section-kicker">What We Stand For</span>
        <h2 className="section-title" style={{ marginBottom: '24px' }}>The Chronos Standard</h2>
        <div className="about-values-grid">
          {VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="about-value-card">
                <div className="trust-icon" style={{ marginBottom: '12px' }}>
                  <Icon size={20} />
                </div>
                <h4 style={{ marginBottom: '6px' }}>{v.title}</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.65 }}>{v.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default About;
