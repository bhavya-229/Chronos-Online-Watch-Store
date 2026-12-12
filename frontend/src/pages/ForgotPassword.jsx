import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, ExternalLink } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    setDevResetUrl('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message);
        if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
      } else {
        setError(data.message || 'Unable to process request');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <div style={{ textAlign: 'center', marginBottom: '22px' }}>
        <Mail size={28} style={{ color: 'var(--primary-color)', marginBottom: '8px' }} />
        <h2 className="font-display" style={{ fontSize: '2rem', marginBottom: '4px' }}>
          Reset Password
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
          Enter your email to receive a secure password recovery link
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {message ? (
        <div>
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '10px',
              background: 'rgba(5, 150, 105, 0.1)',
              border: '1px solid rgba(5, 150, 105, 0.25)',
              color: 'var(--success-color)',
              fontSize: '0.88rem',
              marginBottom: '16px',
            }}
          >
            {message}
          </div>

          {devResetUrl && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '8px',
                background: 'var(--primary-soft)',
                border: '1px solid var(--primary-border)',
                fontSize: '0.82rem',
                marginBottom: '16px',
              }}
            >
              <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--primary-color)' }}>
                Local Mailer Preview (No SMTP Configured):
              </strong>
              <Link
                to={devResetUrl}
                style={{ color: 'var(--primary-color)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                Open Password Reset Link <ExternalLink size={14} />
              </Link>
            </div>
          )}

          <Link to="/login" className="btn btn-outline" style={{ width: '100%' }}>
            <ArrowLeft size={15} /> Back to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Registered Email Address</label>
            <input
              type="email"
              className="form-control"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Sending Link...' : 'Send Reset Link'}
          </button>
          <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '0.86rem' }}>
            <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
              ← Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  );
};

export default ForgotPassword;
