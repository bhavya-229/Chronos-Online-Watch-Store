import React, { useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import {
  LogOut,
  Watch,
  Users,
  Package,
  ShoppingBag,
  LayoutGrid,
  MessageSquare,
  BarChart3,
  Ticket,
  Store,
  Sun,
  Moon,
  RotateCcw,
} from 'lucide-react';

const AdminNavbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = [
    { name: 'Overview', path: '/admin/overview', icon: <BarChart3 size={16} /> },
    { name: 'Watches', path: '/admin/products', icon: <Package size={16} /> },
    { name: 'Orders', path: '/admin/orders', icon: <ShoppingBag size={16} /> },
    { name: 'Returns', path: '/admin/returns', icon: <RotateCcw size={16} /> },
    { name: 'Categories', path: '/admin/categories', icon: <LayoutGrid size={16} /> },
    { name: 'Coupons', path: '/admin/coupons', icon: <Ticket size={16} /> },
    { name: 'Users', path: '/admin/users', icon: <Users size={16} /> },
    { name: 'Messages', path: '/admin/messages', icon: <MessageSquare size={16} /> },
  ];

  return (
    <nav className="navbar">
      <div className="nav-inner container">
        <Link to="/admin/overview" className="navbar-brand">
          <Watch size={20} />
          <span style={{ fontSize: '1.05rem', letterSpacing: '2px' }}>CHRONOS | ADMIN</span>
        </Link>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
          {navLinks.map((link) => {
            const active = location.pathname.startsWith(link.path);
            return (
              <Link
                key={link.name}
                to={link.path}
                className={`nav-cat-btn ${active ? 'nav-cat-btn--active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                {link.icon} {link.name}
              </Link>
            );
          })}
        </div>

        <div className="nav-actions">
          <Link to="/" className="btn btn-outline btn-sm" title="Return to Storefront">
            <Store size={15} /> Store
          </Link>
          <button className="nav-icon-btn" onClick={toggleTheme} title="Toggle Theme">
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <span className="nav-username" style={{ marginLeft: '6px' }}>
            {user?.name || 'Admin'}
          </span>
          <button onClick={handleLogout} className="nav-icon-btn nav-logout" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default AdminNavbar;
