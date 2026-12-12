import React, { useEffect, useState, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CheckCircle2, XCircle, Loader } from 'lucide-react';

const VerifyEmail = () => {
  const { token } = useParams();
  const { user, updateUser } = useContext(AuthContext);
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const verify = async () => {
      try {
        const res = await fetch(`/api/auth/verify-email/${token}`, { method: 'POST' });
        const data = await res.json();
        if (res.ok) {
          setStatus('success');
          setMessage(data.message || 'Your email has been verified!');
          if (user) updateUser({ isVerified: true });
        } else {
          setStatus('error');
          setMessage(data.message || 'Verification link is invalid or expired.');
        }
      } catch {
        setStatus('error');
        setMessage('Network error during verification.');
      }
    };
    verify();
  }, [token]);

  return (
    <div className="form-container" style={{ textAlign: 'center' }}>
      {status === 'loading' && <Loader size={42} style={{ color: 'var(--primary-color)', marginBottom: '12px' }} />}
      {status === 'success' && <CheckCircle2 size={48} style={{ color: 'var(--success-color)', marginBottom: '12px' }} />}
      {status === 'error' && <XCircle size={48} style={{ color: 'var(--danger-color)', marginBottom: '12px' }} />}

      <h2 className="font-display" style={{ fontSize: '2rem', marginBottom: '8px' }}>
        {status === 'success' ? 'Account Verified' : status === 'error' ? 'Verification Failed' : 'Verifying...'}
      </h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>{message}</p>

      <Link to={user ? '/dashboard' : '/login'} className="btn">
        {user ? 'Go to My Account' : 'Sign In'}
      </Link>
    </div>
  );
};

export default VerifyEmail;
