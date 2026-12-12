import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Chronos ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ padding: '80px 24px', textAlign: 'center', maxWidth: '580px' }}>
          <div className="dashboard-section" style={{ padding: '44px 28px' }}>
            <AlertTriangle size={46} style={{ color: 'var(--warning-color)', marginBottom: '14px' }} />
            <h1 className="font-display" style={{ fontSize: '2.1rem', marginBottom: '8px' }}>
              Something Went Off-Beat
            </h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: '22px', fontSize: '0.92rem' }}>
              {this.state.errorMessage}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn" onClick={() => window.location.reload()}>
                <RotateCcw size={16} /> Reload Boutique
              </button>
              <a href="/" className="btn btn-outline">
                <Home size={16} /> Back to Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
