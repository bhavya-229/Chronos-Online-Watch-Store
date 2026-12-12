import React, { useState, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ToastContext } from '../context/ToastContext';
import { Lock } from 'lucide-react';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { showToast } = useContext(ToastContext);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/auth/reset-password/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Password updated! Please sign in with your new password.', 'success');
        navigate('/login');
      } else {
        setError(data.message || 'Reset failed');
      }
    } catch {
      setError('Network error resetting password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <div style={{ textAlign: 'center', marginBottom: '22px' }}>
        <Lock size={28} style={{ color: 'var(--primary-color)', marginBottom: '8px' }} />
        <h2 className="font-display" style={{ fontSize: '2rem', marginBottom: '4px' }}>
          Set New Password
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
          Choose a strong password for your Chronos account
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>New Password</label>
          <input
            type="password"
            className="form-control"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label>Confirm Password</label>
          <input
            type="password"
            className="form-control"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>

      <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '0.86rem' }}>
        <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
          Back to Sign In
        </Link>
      </div>
    </div>
  );
};

export default ResetPassword;
