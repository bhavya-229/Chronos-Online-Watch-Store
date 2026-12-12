import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { WishlistContext } from '../context/WishlistContext';
import { CartContext } from '../context/CartContext';
import { ToastContext } from '../context/ToastContext';
import { useNavigate, Link } from 'react-router-dom';
import { formatINR, formatDate, ORDER_STATUS_CONFIG } from '../utils/format';
import { usePageTitle } from '../utils/seo';
import {
  User,
  ShoppingBag,
  Heart,
  Package,
  LogOut,
  Eye,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  RotateCcw,
  MailCheck,
  ExternalLink,
} from 'lucide-react';

const UserDashboard = () => {
  usePageTitle('My Collector Account');
  const { user, token, logout, updateUser } = useContext(AuthContext);
  const { wishlistItems, removeFromWishlist } = useContext(WishlistContext);
  const { addToCart } = useContext(CartContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('orders');
  const [devVerifyLink, setDevVerifyLink] = useState('');

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    oldPassword: '',
    password: '',
  });
  const [updatingProfile, setUpdatingProfile] = useState(false);

  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    isDefault: false,
  });
  const [showAddrForm, setShowAddrForm] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    const fetchDashboard = async () => {
      try {
        const [ordRes, addrRes, retRes] = await Promise.all([
          fetch('/api/orders/myorders', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/users/addresses', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/returns/my', { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        if (ordRes.ok) {
          const data = await ordRes.json();
          setOrders(Array.isArray(data) ? data : []);
        }
        if (addrRes.ok) {
          const aData = await addrRes.json();
          setAddresses(Array.isArray(aData) ? aData : []);
        }
        if (retRes.ok) {
          const rData = await retRes.json();
          setReturns(Array.isArray(rData) ? rData : []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [user, token, navigate]);

  if (!user) return null;

  const handleResendVerify = async () => {
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        if (data.devVerificationUrl) setDevVerifyLink(data.devVerificationUrl);
      }
    } catch {
      showToast('Unable to send verification link', 'error');
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setUpdatingProfile(true);
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (res.ok) {
        updateUser(data);
        showToast('Profile updated successfully', 'success');
        setProfileForm((prev) => ({ ...prev, oldPassword: '', password: '' }));
      } else {
        showToast(data.message || 'Update failed', 'error');
      }
    } catch {
      showToast('Network error updating profile', 'error');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/users/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newAddr),
      });
      const data = await res.json();
      if (res.ok) {
        setAddresses(data);
        setShowAddrForm(false);
        setNewAddr({
          label: 'Home',
          fullName: user.name,
          phone: user.phone || '',
          address: '',
          city: '',
          state: '',
          postalCode: '',
          isDefault: false,
        });
        showToast('Address saved', 'success');
      } else {
        showToast(data.message || 'Failed to save address', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
  };

  const handleSetDefaultAddr = async (addrId) => {
    const res = await fetch(`/api/users/addresses/${addrId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) {
      setAddresses(await res.json());
      showToast('Default address updated', 'info');
    }
  };

  const handleDeleteAddr = async (addrId) => {
    const res = await fetch(`/api/users/addresses/${addrId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setAddresses(await res.json());
      showToast('Address removed', 'info');
    }
  };

  const totalSpent = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + (o.totalPrice || 0), 0);

  return (
    <div style={{ padding: '36px 0 64px', maxWidth: '1120px', margin: '0 auto' }}>
      <div className="dashboard-banner">
        <div className="dashboard-avatar">{user.name?.charAt(0).toUpperCase()}</div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2 className="font-display" style={{ fontSize: '1.85rem', marginBottom: 0 }}>
              Welcome back, {user.name?.split(' ')[0]}
            </h2>
            {user.isVerified ? (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: 'rgba(5,150,105,0.14)', color: 'var(--success-color)' }}>
                ✓ Verified
              </span>
            ) : (
              <button className="btn btn-outline btn-sm" onClick={handleResendVerify}>
                <MailCheck size={14} /> Verify Email
              </button>
            )}
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '3px' }}>{user.email}</p>
          {devVerifyLink && (
            <Link to={devVerifyLink} style={{ fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
              Open Dev Verification Link <ExternalLink size={12} />
            </Link>
          )}
        </div>
        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="btn btn-outline btn-sm"
          style={{ marginLeft: 'auto' }}
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <ShoppingBag size={26} style={{ color: 'var(--primary-color)' }} />
          <div>
            <div className="stat-num">{orders.length}</div>
            <div className="stat-label">Total Orders</div>
          </div>
        </div>
        <div className="stat-card">
          <Package size={26} style={{ color: 'var(--success-color)' }} />
          <div>
            <div className="stat-num">{orders.filter((o) => o.status === 'Delivered').length}</div>
            <div className="stat-label">Delivered</div>
          </div>
        </div>
        <div className="stat-card">
          <Heart size={26} style={{ color: 'var(--danger-color)' }} />
          <div>
            <div className="stat-num">{wishlistItems.length}</div>
            <div className="stat-label">Wishlist</div>
          </div>
        </div>
        <div className="stat-card">
          <CheckCircle2 size={26} style={{ color: 'var(--info-color)' }} />
          <div>
            <div className="stat-num font-mono" style={{ fontSize: '1.3rem' }}>{formatINR(totalSpent)}</div>
            <div className="stat-label">Lifetime Spend</div>
          </div>
        </div>
      </div>

      <div className="dashboard-tabs">
        {[
          { id: 'orders', label: 'My Orders', icon: <ShoppingBag size={15} /> },
          { id: 'returns', label: `Returns & Warranty (${returns.length})`, icon: <RotateCcw size={15} /> },
          { id: 'wishlist', label: `Wishlist (${wishlistItems.length})`, icon: <Heart size={15} /> },
          { id: 'addresses', label: `Addresses (${addresses.length})`, icon: <MapPin size={15} /> },
          { id: 'profile', label: 'Profile & Security', icon: <User size={15} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`dash-tab ${activeTab === tab.id ? 'dash-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'orders' && (
        <div className="dashboard-section">
          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="empty-state" style={{ border: 'none', padding: '40px 20px' }}>
              <ShoppingBag size={40} style={{ opacity: 0.35, marginBottom: '12px' }} />
              <p style={{ marginBottom: '16px' }}>You haven't placed any orders yet.</p>
              <Link to="/shop" className="btn">Browse Collection</Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Date</th>
                    <th>Items</th>
                    <th>Payment</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const st = ORDER_STATUS_CONFIG[order.status] || ORDER_STATUS_CONFIG.Processing;
                    return (
                      <tr key={order._id}>
                        <td className="font-mono" style={{ fontWeight: 700 }}>
                          #{order._id.substring(0, 10).toUpperCase()}
                        </td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td>{order.orderItems?.reduce((a, i) => a + i.quantity, 0) || 0} pcs</td>
                        <td><span style={{ fontSize: '0.82rem' }}>{order.paymentMethod}</span></td>
                        <td className="font-mono" style={{ fontWeight: 700, color: 'var(--primary-color)' }}>
                          {formatINR(order.totalPrice)}
                        </td>
                        <td>
                          <span style={{ background: st.bg, color: st.color, padding: '4px 11px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700 }}>
                            {st.label}
                          </span>
                        </td>
                        <td>
                          <Link to={`/order/${order._id}`} className="btn btn-outline btn-sm">
                            <Eye size={14} /> Details
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'returns' && (
        <div className="dashboard-section">
          {returns.length === 0 ? (
            <div className="empty-state" style={{ border: 'none' }}>
              <RotateCcw size={40} style={{ opacity: 0.35, marginBottom: '12px' }} />
              <p>No return or warranty service claims submitted.</p>
              <p style={{ fontSize: '0.84rem', marginTop: '6px' }}>
                You can request a return, exchange, or warranty service directly from any Delivered order's detail page.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {returns.map((ret) => (
                <div key={ret._id} style={{ padding: '16px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                    <strong>{ret.requestType} — Order #{String(ret.order?._id || ret.order).slice(0, 10).toUpperCase()}</strong>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: 'var(--primary-soft)', color: 'var(--primary-color)' }}>
                      {ret.status}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '6px' }}>{ret.reason}</p>
                  {ret.adminNote && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--success-color)', fontWeight: 600 }}>
                      Concierge Response: {ret.adminNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="dashboard-section">
          {wishlistItems.length === 0 ? (
            <div className="empty-state" style={{ border: 'none' }}>
              <Heart size={40} style={{ opacity: 0.35, marginBottom: '12px' }} />
              <p style={{ marginBottom: '16px' }}>Your wishlist is currently empty.</p>
              <Link to="/shop" className="btn">Discover Watches</Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {wishlistItems.map((item) => (
                <div
                  key={item._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-color)',
                    flexWrap: 'wrap',
                  }}
                >
                  <img
                    src={item.images?.[0] || 'https://placehold.co/80x80?text=Watch'}
                    alt={item.name}
                    style={{ width: '60px', height: '60px', objectFit: 'contain', background: '#fff', borderRadius: '8px', padding: '4px' }}
                  />
                  <div style={{ flex: 1, minWidth: '180px' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--primary-color)', fontWeight: 700, textTransform: 'uppercase' }}>{item.brand}</div>
                    <Link to={`/product/${item._id}`} style={{ fontWeight: 700 }}>{item.name}</Link>
                  </div>
                  <div className="font-mono" style={{ fontWeight: 700 }}>{formatINR(item.price)}</div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn btn-sm"
                      disabled={item.countInStock === 0}
                      onClick={() => {
                        addToCart(item, 1, { openDrawer: true });
                        showToast(`${item.name} added to bag`, 'success');
                      }}
                    >
                      Add to Bag
                    </button>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => removeFromWishlist(item._id)}
                      title="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'addresses' && (
        <div className="dashboard-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <h3 style={{ margin: 0 }}>Saved Delivery Addresses</h3>
            <button className="btn btn-sm" onClick={() => setShowAddrForm((v) => !v)}>
              <Plus size={15} /> {showAddrForm ? 'Cancel' : 'Add New Address'}
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={handleAddAddress}
              style={{
                background: 'var(--bg-color)',
                border: '1px solid var(--border-color)',
                borderRadius: '10px',
                padding: '20px',
                marginBottom: '20px',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div className="form-group">
                  <label>Label</label>
                  <select className="form-control" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}>
                    <option>Home</option>
                    <option>Office</option>
                    <option>Studio</option>
                    <option>Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Full Name</label>
                  <input className="form-control" value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input className="form-control" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} required />
                </div>
              </div>
              <div className="form-group">
                <label>Street Address</label>
                <input className="form-control" value={newAddr.address} onChange={(e) => setNewAddr({ ...newAddr, address: e.target.value })} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
                <div className="form-group">
                  <label>City</label>
                  <input className="form-control" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input className="form-control" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>PIN Code</label>
                  <input className="form-control" maxLength={6} value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} required />
                </div>
              </div>
              <button type="submit" className="btn">Save Address</button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No saved addresses yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              {addresses.map((addr) => (
                <div
                  key={addr._id}
                  style={{
                    border: `1px solid ${addr.isDefault ? 'var(--primary-color)' : 'var(--border-color)'}`,
                    borderRadius: '10px',
                    padding: '16px',
                    background: 'var(--bg-color)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--primary-color)' }}>{addr.label}</span>
                    {addr.isDefault && (
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, background: 'var(--primary-soft)', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: '999px' }}>
                        Default
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 600, marginBottom: '4px' }}>{addr.fullName}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '12px' }}>
                    {addr.address}<br />
                    {addr.city}, {addr.state} – {addr.postalCode}<br />
                    {addr.phone}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {!addr.isDefault && (
                      <button className="btn btn-outline btn-sm" onClick={() => handleSetDefaultAddr(addr._id)}>
                        Set Default
                      </button>
                    )}
                    <button className="btn btn-outline btn-sm" onClick={() => handleDeleteAddr(addr._id)} style={{ color: 'var(--danger-color)' }}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="dashboard-section">
          <form onSubmit={handleProfileUpdate} style={{ maxWidth: '480px' }}>
            <div className="form-group">
              <label>Full Name</label>
              <input className="form-control" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input className="form-control" type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input className="form-control" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="+91 98765 43210" />
            </div>
            <hr style={{ borderColor: 'var(--border-color)', margin: '20px 0' }} />
            <div className="form-group">
              <label>Current Password (only to change password)</label>
              <input className="form-control" type="password" value={profileForm.oldPassword} onChange={(e) => setProfileForm({ ...profileForm, oldPassword: e.target.value })} />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input className="form-control" type="password" value={profileForm.password} onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} />
            </div>
            <button type="submit" className="btn" disabled={updatingProfile}>
              {updatingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
