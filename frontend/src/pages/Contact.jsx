import React, { useState, useContext } from 'react';
import { MapPin, Phone, Mail, Send, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ToastContext } from '../context/ToastContext';

const Contact = () => {
  const { showToast } = useContext(ToastContext);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setSent(true);
        setForm({ name: '', email: '', subject: '', message: '' });
        showToast('Inquiry sent to our concierge team!', 'success');
      } else {
        const data = await res.json();
        setError(data.message || 'Something went wrong. Please try again.');
      }
    } catch {
      setError('Failed to send message. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '24px 0 64px' }}>
      <div style={{ textAlign: 'center', padding: '24px 20px 36px' }}>
        <div className="hero-eyebrow" style={{ color: 'var(--primary-color)', background: 'var(--primary-soft)', borderColor: 'var(--primary-border)' }}>
          <Info size={13} /> Concierge Support
        </div>
        <h1 className="font-display" style={{ fontSize: '2.6rem', marginBottom: '10px' }}>Get in Touch</h1>
        <p style={{ color: 'var(--text-muted)', maxWidth: '520px', margin: '0 auto', lineHeight: 1.7 }}>
          Looking for a specific reference, authenticity verification, or assistance with your order? Our Chronos watch specialists are ready to assist.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="contact-info-card">
            <div className="contact-info-icon"><MapPin size={20} /></div>
            <div>
              <h4 style={{ marginBottom: '4px' }}>Visit Our Boutique</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                CHRONOS Horology HQ<br />
                College Road, Nadiad<br />
                Gujarat 387001, India
              </p>
            </div>
          </div>

          <div className="contact-info-card">
            <div className="contact-info-icon"><Phone size={20} /></div>
            <div>
              <h4 style={{ marginBottom: '4px' }}>Speak With Us</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                +91 98765 43210<br />
                Mon–Sat · 10:00 AM – 7:30 PM IST
              </p>
            </div>
          </div>

          <div className="contact-info-card">
            <div className="contact-info-icon"><Mail size={20} /></div>
            <div>
              <h4 style={{ marginBottom: '4px' }}>Email Concierge</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                support@chronoswatches.in<br />
                concierge@chronoswatches.in
              </p>
            </div>
          </div>

          <div className="dashboard-section" style={{ background: 'var(--primary-soft)', borderColor: 'var(--primary-border)' }}>
            <p style={{ fontSize: '0.88rem', marginBottom: '12px' }}>
              Curious about our 14-point inspection process and brand history?
            </p>
            <Link to="/about" className="btn btn-outline btn-sm">Learn About Chronos →</Link>
          </div>
        </div>

        <div className="dashboard-section" style={{ padding: '32px' }}>
          <h3 style={{ marginBottom: '6px' }}>Send a Message</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '22px' }}>
            Messages go directly to our admin concierge inbox.
          </p>

          {sent ? (
            <div style={{ textAlign: 'center', padding: '36px 16px' }}>
              <Send size={42} style={{ color: 'var(--primary-color)', marginBottom: '12px' }} />
              <h4 style={{ marginBottom: '6px' }}>Message Sent Successfully!</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '18px' }}>
                Our concierge team will reply shortly.
              </p>
              <button className="btn btn-outline" onClick={() => setSent(false)}>Send Another</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && <div className="alert alert-danger">{error}</div>}
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" name="name" className="form-control" placeholder="Your full name" value={form.name} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" name="email" className="form-control" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Subject</label>
                <select name="subject" className="form-control" value={form.subject} onChange={handleChange} required>
                  <option value="">Select a topic...</option>
                  <option value="Order Inquiry">Order Inquiry</option>
                  <option value="Product Question">Product / Authenticity Question</option>
                  <option value="Return / Exchange">Return / Exchange</option>
                  <option value="Private Sourcing">Private Sourcing Request</option>
                  <option value="General Inquiry">General Inquiry</option>
                </select>
              </div>
              <div className="form-group">
                <label>Message</label>
                <textarea name="message" className="form-control" rows={4} placeholder="How can we help you today?" value={form.message} onChange={handleChange} required />
              </div>
              <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
