import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { ToastContext } from '../context/ToastContext';
import { formatINR } from '../utils/format';
import { usePageTitle } from '../utils/seo';
import { Sparkles, ArrowRight, RotateCcw, ShoppingBag, CheckCircle2, Star } from 'lucide-react';

const WatchFinder = () => {
  usePageTitle('Watch Finder Concierge', 'Take a 4-step horology quiz to find your ideal timepiece.');
  const { addToCart } = useContext(CartContext);
  const { showToast } = useContext(ToastContext);

  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState({
    occasion: 'everyday',
    movement: 'any',
    wristSize: 'medium',
    budget: 'mid',
  });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const runFinder = async (finalAnswers = answers) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams(finalAnswers).toString();
      const res = await fetch(`/api/products/finder?${qs}`);
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
    } catch {
      showToast('Failed to fetch watch recommendations', 'error');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      num: 1,
      field: 'occasion',
      title: 'Where will you wear this timepiece most?',
      options: [
        { val: 'everyday', title: 'Everyday Precision', desc: 'Versatile icons from office hours to weekend dinners' },
        { val: 'formal', title: 'Formal & Black Tie', desc: 'Slim dress silhouettes and haute horlogerie' },
        { val: 'sport', title: 'Sport, Dive & Adventure', desc: 'High water resistance, chronographs & GPS titanium' },
        { val: 'gift', title: 'Milestone Gift', desc: 'Collector favorites with enduring legacy appeal' },
      ],
    },
    {
      num: 2,
      field: 'movement',
      title: 'Which movement heart speaks to you?',
      options: [
        { val: 'automatic', title: 'Automatic Mechanical', desc: 'Self-winding rotor powered by wrist motion' },
        { val: 'manual', title: 'Manual Hand-Wound', desc: 'Pure traditional ritual and thin case profiles' },
        { val: 'smart', title: 'Smart & Connected', desc: 'Solar GPS, OLED metrics, and multi-day sensors' },
        { val: 'any', title: 'Open to Expert Suggestion', desc: 'Prioritize style, fit, and value across calibres' },
      ],
    },
    {
      num: 3,
      field: 'wristSize',
      title: 'What is your wrist proportion?',
      options: [
        { val: 'small', title: 'Slim Wrist (Under 16 cm)', desc: 'Best paired with 28mm – 39mm cases' },
        { val: 'medium', title: 'Balanced Wrist (16 – 18.5 cm)', desc: 'Ideal for classic 38mm – 42mm cases' },
        { val: 'large', title: 'Broad Wrist (Above 18.5 cm)', desc: 'Commands 41mm – 51mm cases effortlessly' },
      ],
    },
    {
      num: 4,
      field: 'budget',
      title: 'Choose your target investment range',
      options: [
        { val: 'entry', title: 'Under ₹35,000', desc: 'Accessible Seiko, Casio G-Shock & lifestyle favorites' },
        { val: 'mid', title: '₹35,000 – ₹2,50,000', desc: 'Swiss automatics, Cartier, TAG Heuer & Garmin Fenix' },
        { val: 'luxury', title: '₹2,50,000 – ₹9,00,000', desc: 'Omega Moonwatch, Rolex Submariner & Jaeger-LeCoultre' },
        { val: 'grail', title: 'Above ₹9,00,000', desc: 'Audemars Piguet, A. Lange & Söhne, Vacheron Constantin' },
      ],
    },
  ];

  const current = steps.find((s) => s.num === step);

  return (
    <div style={{ padding: '40px 0 68px', maxWidth: '940px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div className="hero-eyebrow" style={{ color: 'var(--primary-color)', background: 'var(--primary-soft)', borderColor: 'var(--primary-border)' }}>
          <Sparkles size={13} /> Horology Concierge
        </div>
        <h1 className="font-display" style={{ fontSize: '2.6rem', marginBottom: '8px' }}>
          Chronos Watch Finder
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Answer four quick questions to discover the timepieces curated for your wrist and occasion.
        </p>
      </div>

      {results === null ? (
        <div className="dashboard-section" style={{ padding: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-color)', textTransform: 'uppercase' }}>
              Question {step} of 4
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {[1, 2, 3, 4].map((n) => (
                <span
                  key={n}
                  style={{
                    width: '28px',
                    height: '6px',
                    borderRadius: '999px',
                    background: n <= step ? 'var(--primary-color)' : 'var(--border-color)',
                  }}
                />
              ))}
            </div>
          </div>

          <h2 style={{ fontSize: '1.35rem', marginBottom: '20px' }}>{current.title}</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px', marginBottom: '24px' }}>
            {current.options.map((opt) => {
              const selected = answers[current.field] === opt.val;
              return (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setAnswers({ ...answers, [current.field]: opt.val })}
                  style={{
                    textAlign: 'left',
                    padding: '18px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    background: selected ? 'var(--primary-soft)' : 'var(--bg-color)',
                    border: `1.5px solid ${selected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                    color: 'var(--text-main)',
                    transition: 'var(--transition)',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: '5px', color: selected ? 'var(--primary-color)' : 'var(--text-main)' }}>
                    {opt.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    {opt.desc}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
            <button
              type="button"
              className="btn btn-outline"
              disabled={step === 1}
              onClick={() => setStep((s) => s - 1)}
            >
              Back
            </button>
            {step < 4 ? (
              <button type="button" className="btn" onClick={() => setStep((s) => s + 1)}>
                Next Question <ArrowRight size={16} />
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => runFinder(answers)} disabled={loading}>
                {loading ? 'Analyzing Collection...' : 'Reveal My Matches'} <Sparkles size={16} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <h2 style={{ margin: 0 }}>Your Personalized Recommendations</h2>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                setResults(null);
                setStep(1);
              }}
            >
              <RotateCcw size={14} /> Retake Quiz
            </button>
          </div>

          <div className="product-grid">
            {results.map((watch) => (
              <div key={watch._id} className="product-card">
                <div className="card-badges">
                  <span className="badge-pill badge-gold">{watch.matchScore}% Match</span>
                </div>
                <Link to={`/product/${watch._id}`} className="product-img-wrapper">
                  <img src={watch.images?.[0]} alt={watch.name} className="product-img" loading="lazy" />
                </Link>
                <div className="product-info">
                  <span className="product-brand">{watch.brand}</span>
                  <Link to={`/product/${watch._id}`}>
                    <h3 className="product-title">{watch.name}</h3>
                  </Link>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px' }}>
                    {watch.matchReasons?.slice(0, 2).map((reason) => (
                      <span key={reason} style={{ fontSize: '0.76rem', color: 'var(--success-color)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <CheckCircle2 size={12} /> {reason}
                      </span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', marginBottom: '12px' }}>
                    <span className="product-price">{formatINR(watch.price)}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.82rem', fontWeight: 600 }}>
                      <Star size={14} fill="var(--primary-color)" stroke="var(--primary-color)" /> {watch.rating}
                    </span>
                  </div>
                  <button
                    className="btn"
                    onClick={() => {
                      addToCart(watch, 1, { openDrawer: true });
                      showToast(`${watch.name} added to bag`, 'success');
                    }}
                  >
                    <ShoppingBag size={15} /> Add to Bag
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WatchFinder;
