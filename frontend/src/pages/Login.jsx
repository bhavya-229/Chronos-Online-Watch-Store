import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { Watch } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();

  const submitLogin = async (loginEmail, loginPassword) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        login(data);
        showToast(`Welcome back, ${data.name.split(' ')[0]}!`, 'success');
        navigate(data.role === 'admin' ? '/admin/overview' : '/dashboard');
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitLogin(email, password);
  };

  return (
    <div className="form-container">
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <Watch size={28} style={{ color: 'var(--primary-color)', marginBottom: '8px' }} />
        <h2 className="font-display" style={{ fontSize: '2rem', marginBottom: '4px' }}>Welcome Back</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
          Sign in to access your saved wishlist, addresses, and orders
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="form-control"
            required
          />
        </div>
        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px' }}>
            <label style={{ margin: 0 }}>Password</label>
            <Link to="/forgot-password" style={{ fontSize: '0.78rem', color: 'var(--primary-color)', fontWeight: 600 }}>
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="form-control"
            required
          />
        </div>
        <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', textAlign: 'center' }}>
          Quick Demo Access
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setEmail('user@example.com');
              setPassword('password123');
            }}
          >
            Fill Customer
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setEmail('admin@example.com');
              setPassword('password123');
            }}
          >
            Fill Admin
          </button>
        </div>
      </div>

      <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.88rem' }}>
        New to CHRONOS?{' '}
        <Link to="/register" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
          Create an Account
        </Link>
      </div>
    </div>
  );
};

export default Login;
