import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { useNavigate, Routes, Route, Navigate, Link } from 'react-router-dom';
import { RevenueTrendChart, CategoryBreakdownChart } from '../components/AdminCharts';
import { formatINR, formatDate, ORDER_STATUS_CONFIG } from '../utils/format';
import {
  Edit2,
  Trash2,
  Plus,
  X,
  Mail,
  MailOpen,
  IndianRupee,
  ShoppingBag,
  Users,
  AlertTriangle,
  TrendingUp,
  Search,
  Eye,
  Star,
  Ticket,
  RotateCcw,
} from 'lucide-react';

const Modal = ({ title, onClose, wide = false, children }) => (
  <div className="modal-overlay" onClick={onClose}>
    <div className="modal-box" style={{ maxWidth: wide ? '720px' : '520px' }} onClick={(e) => e.stopPropagation()}>
      <div className="modal-header">
        <h3 style={{ margin: 0 }}>{title}</h3>
        <button onClick={onClose} className="modal-close"><X size={20} /></button>
      </div>
      {children}
    </div>
  </div>
);

const ConfirmDialog = ({ message, onConfirm, onCancel }) => (
  <Modal title="Confirm Action" onClose={onCancel}>
    <p style={{ color: 'var(--text-muted)', marginBottom: '22px' }}>{message}</p>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
      <button className="btn btn-outline" onClick={onCancel}>Cancel</button>
      <button className="btn btn-danger" onClick={onConfirm}>Confirm Delete</button>
    </div>
  </Modal>
);

// ═══════════════════════════
// 1. ANALYTICS OVERVIEW
// ═══════════════════════════
const OverviewAdmin = ({ token }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/orders/stats', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div className="skeleton-card" style={{ height: '360px' }} />;
  if (!stats) return <p>Could not load analytics.</p>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '2.1rem', marginBottom: '2px' }}>Boutique Analytics</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Real-time revenue, inventory health, and fulfillment overview
          </p>
        </div>
        <Link to="/admin/products" className="btn btn-sm">
          <Plus size={15} /> Add New Watch
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="trust-icon"><IndianRupee size={20} /></div>
          <div>
            <div className="stat-num font-mono" style={{ fontSize: '1.35rem' }}>{formatINR(stats.totalRevenue)}</div>
            <div className="stat-label">Total Revenue (Non-Cancelled)</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="trust-icon"><ShoppingBag size={20} /></div>
          <div>
            <div className="stat-num">{stats.totalOrders}</div>
            <div className="stat-label">
              Orders ({stats.processingOrders} processing · {stats.deliveredOrders} delivered)
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="trust-icon"><TrendingUp size={20} /></div>
          <div>
            <div className="stat-num font-mono" style={{ fontSize: '1.35rem' }}>{formatINR(stats.avgOrderValue)}</div>
            <div className="stat-label">Average Order Value</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="trust-icon"><Users size={20} /></div>
          <div>
            <div className="stat-num">{stats.totalCustomers}</div>
            <div className="stat-label">{stats.totalProducts} Active Watch SKUs</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="admin-charts-grid">
        <div className="dashboard-section">
          <h3 style={{ marginBottom: '14px', fontSize: '1rem' }}>30-Day Revenue Trend</h3>
          <RevenueTrendChart data={stats.revenueTrend} />
        </div>
        <div className="dashboard-section">
          <h3 style={{ marginBottom: '14px', fontSize: '1rem' }}>Sales by Watch Category</h3>
          <CategoryBreakdownChart data={stats.categoryBreakdown} />
        </div>
      </div>

      {/* Low Stock & Recent Orders */}
      <div className="admin-charts-grid">
        <div className="dashboard-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={17} style={{ color: 'var(--warning-color)' }} /> Low Stock Alerts (≤ 3 units)
            </h3>
            <Link to="/admin/products" style={{ fontSize: '0.82rem', color: 'var(--primary-color)', fontWeight: 600 }}>Manage Stock →</Link>
          </div>
          {stats.lowStockProducts?.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>All watches are well stocked.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {stats.lowStockProducts.map((p) => (
                <div key={p._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <img src={p.images?.[0]} alt={p.name} style={{ width: '38px', height: '38px', objectFit: 'contain', background: '#fff', borderRadius: '6px' }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.brand} · {p.category}</div>
                    </div>
                  </div>
                  <span style={{ fontWeight: 700, fontSize: '0.78rem', padding: '3px 10px', borderRadius: '999px', background: p.countInStock === 0 ? 'rgba(220,38,38,0.14)' : 'rgba(217,119,6,0.14)', color: p.countInStock === 0 ? 'var(--danger-color)' : 'var(--warning-color)', whiteSpace: 'nowrap' }}>
                    {p.countInStock === 0 ? 'Out of Stock' : `${p.countInStock} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="dashboard-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Recent Orders</h3>
            <Link to="/admin/orders" style={{ fontSize: '0.82rem', color: 'var(--primary-color)', fontWeight: 600 }}>All Orders →</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {stats.recentOrders?.map((o) => {
              const st = ORDER_STATUS_CONFIG[o.status] || ORDER_STATUS_CONFIG.Processing;
              return (
                <div key={o._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', gap: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{o.user?.name || 'Customer'}</div>
                    <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      #{o._id.substring(0, 8).toUpperCase()} · {formatDate(o.createdAt)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="font-mono" style={{ fontWeight: 700, fontSize: '0.86rem' }}>{formatINR(o.totalPrice)}</div>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: st.bg, color: st.color }}>{st.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════
// 2. PRODUCTS MANAGEMENT
// ═══════════════════════════
const EMPTY_PRODUCT = {
  name: '',
  sku: '',
  brand: '',
  category: 'Mechanical',
  price: '',
  originalPrice: '',
  countInStock: 10,
  featured: false,
  description: '',
  images: [],
  specifications: {
    movement: 'Automatic',
    caseDiameter: '40 mm',
    caseMaterial: 'Stainless Steel',
    strapMaterial: 'Stainless Steel',
    waterResistance: '100m',
    crystal: 'Sapphire Crystal',
    dialColor: 'Black',
    powerReserve: '42 Hours',
    warranty: '2 Years International',
  },
};

const ProductsAdmin = ({ token }) => {
  const { showToast } = useContext(ToastContext);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [uploading, setUploading] = useState(false);

  const loadData = async () => {
    const [pRes, cRes] = await Promise.all([fetch('/api/products'), fetch('/api/categories')]);
    if (pRes.ok) setProducts(await pRes.json());
    if (cRes.ok) setCategories(await cRes.json());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const url = editingProduct._id ? `/api/products/${editingProduct._id}` : '/api/products';
    const method = editingProduct._id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(editingProduct),
    });
    if (res.ok) {
      const saved = await res.json();
      showToast(editingProduct._id ? 'Timepiece updated' : 'Timepiece created', 'success');
      if (saved.notifiedAlerts > 0) {
        showToast(`Back-in-stock alert sent to ${saved.notifiedAlerts} waitlisted collector(s)!`, 'info');
      }
      setIsModalOpen(false);
      loadData();
    } else {
      const err = await res.json();
      showToast(err.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async () => {
    const res = await fetch(`/api/products/${confirmDeleteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setConfirmDeleteId(null);
    if (res.ok) {
      showToast('Timepiece deleted', 'info');
      loadData();
    }
  };

  const uploadFileHandler = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    setUploading(true);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setEditingProduct((prev) => ({
          ...prev,
          images: [...(prev.images || []).filter(Boolean), data.image],
        }));
        showToast('Image uploaded', 'success');
      } else {
        showToast(data.message || 'Upload failed', 'error');
      }
    } catch {
      showToast('Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <h2 style={{ margin: 0 }}>Manage Watches ({filtered.length})</h2>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div className="nav-search-input-box" style={{ background: 'var(--card-bg)' }}>
            <Search size={15} style={{ color: 'var(--text-muted)' }} />
            <input
              className="nav-search-input"
              placeholder="Filter watches..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => {
              setEditingProduct({ ...EMPTY_PRODUCT, specifications: { ...EMPTY_PRODUCT.specifications } });
              setIsModalOpen(true);
            }}
            className="btn"
          >
            <Plus size={16} /> Add Watch
          </button>
        </div>
      </div>

      <div className="dashboard-section table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead>
            <tr>
              <th>Timepiece</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Curated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p._id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img src={p.images?.[0] || 'https://placehold.co/40x40?text=W'} alt={p.name} style={{ width: '40px', height: '40px', objectFit: 'contain', background: '#fff', borderRadius: '6px', border: '1px solid var(--border-color)' }} />
                    <div>
                      <div style={{ fontWeight: 700 }}>{p.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.brand} {p.sku ? `· ${p.sku}` : ''}</div>
                    </div>
                  </div>
                </td>
                <td>{p.category}</td>
                <td className="font-mono" style={{ fontWeight: 700 }}>{formatINR(p.price)}</td>
                <td>
                  <span style={{ fontWeight: 700, fontSize: '0.78rem', padding: '3px 9px', borderRadius: '999px', background: p.countInStock <= 3 ? 'rgba(217,119,6,0.14)' : 'rgba(5,150,105,0.14)', color: p.countInStock === 0 ? 'var(--danger-color)' : p.countInStock <= 3 ? 'var(--warning-color)' : 'var(--success-color)' }}>
                    {p.countInStock} units
                  </span>
                </td>
                <td>{p.featured ? <Star size={16} fill="var(--primary-color)" stroke="var(--primary-color)" /> : '—'}</td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => {
                        setEditingProduct({
                          ...EMPTY_PRODUCT,
                          ...p,
                          specifications: { ...EMPTY_PRODUCT.specifications, ...(p.specifications || {}) },
                        });
                        setIsModalOpen(true);
                      }}
                      className="btn btn-outline btn-sm"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => setConfirmDeleteId(p._id)} className="btn btn-danger btn-sm">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && editingProduct && (
        <Modal title={editingProduct._id ? 'Edit Timepiece' : 'Add New Timepiece'} wide onClose={() => setIsModalOpen(false)}>
          <form onSubmit={handleSave}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Watch Name</label>
                <input className="form-control" value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Brand</label>
                <input className="form-control" value={editingProduct.brand} onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select className="form-control" value={editingProduct.category} onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })} required>
                  {(categories.length > 0 ? categories.map((c) => c.name) : ['Mechanical', 'Luxury', 'Smart', 'For Him', 'For Her', 'For Kids']).map((cName) => (
                    <option key={cName} value={cName}>{cName}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>SKU / Reference</label>
                <input className="form-control" value={editingProduct.sku || ''} onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })} placeholder="CHR-OMG-310" />
              </div>
              <div className="form-group">
                <label>Sale Price (₹)</label>
                <input className="form-control" type="number" min="0" value={editingProduct.price} onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })} required />
              </div>
              <div className="form-group">
                <label>Original MRP (₹, optional)</label>
                <input className="form-control" type="number" min="0" value={editingProduct.originalPrice || ''} onChange={(e) => setEditingProduct({ ...editingProduct, originalPrice: e.target.value ? Number(e.target.value) : '' })} />
              </div>
              <div className="form-group">
                <label>Stock Quantity</label>
                <input className="form-control" type="number" min="0" value={editingProduct.countInStock} onChange={(e) => setEditingProduct({ ...editingProduct, countInStock: Number(e.target.value) })} required />
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0 }}>
                  <input type="checkbox" checked={Boolean(editingProduct.featured)} onChange={(e) => setEditingProduct({ ...editingProduct, featured: e.target.checked })} />
                  Feature on Storefront Hero / Curated
                </label>
              </div>
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea className="form-control" rows={3} value={editingProduct.description} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} required />
            </div>

            <div className="form-group">
              <label>Images (Comma-separated URLs or Upload File)</label>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <input
                  className="form-control"
                  value={editingProduct.images?.join(', ') || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, images: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                  placeholder="/watch-img/..."
                />
                <input type="file" onChange={uploadFileHandler} disabled={uploading} style={{ maxWidth: '210px' }} />
              </div>
            </div>

            <h4 style={{ fontSize: '0.84rem', textTransform: 'uppercase', color: 'var(--text-muted)', margin: '16px 0 10px' }}>
              Horology Specifications
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '18px' }}>
              {[
                ['movement', 'Movement'],
                ['caseDiameter', 'Case Size'],
                ['caseMaterial', 'Case Material'],
                ['strapMaterial', 'Strap Material'],
                ['waterResistance', 'Water Resistance'],
                ['crystal', 'Crystal'],
                ['dialColor', 'Dial Color'],
                ['powerReserve', 'Power Reserve'],
                ['warranty', 'Warranty'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>{label}</label>
                  <input
                    className="form-control"
                    style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                    value={editingProduct.specifications?.[key] || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        specifications: { ...editingProduct.specifications, [key]: e.target.value },
                      })
                    }
                  />
                </div>
              ))}
            </div>

            <button className="btn" style={{ width: '100%' }} type="submit">Save Timepiece</button>
          </form>
        </Modal>
      )}

      {confirmDeleteId && (
        <ConfirmDialog
          message="Permanently delete this watch from the catalog?"
          onConfirm={handleDelete}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </div>
  );
};

// ═══════════════════════════
// 3. ORDERS MANAGEMENT
// ═══════════════════════════
const OrdersAdmin = ({ token }) => {
  const { showToast } = useContext(ToastContext);
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [inspectOrder, setInspectOrder] = useState(null);
  const [trackingDraft, setTrackingDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchOrders = async () => {
    const res = await fetch(`/api/orders?status=${statusFilter}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setOrders(await res.json());
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const updateOrder = async (id, payload) => {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const updated = await res.json();
      showToast('Order updated', 'success');
      fetchOrders();
      if (inspectOrder?._id === id) setInspectOrder({ ...inspectOrder, ...updated });
    }
  };

  const deleteOrder = async () => {
    const res = await fetch(`/api/orders/${confirmDeleteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setConfirmDeleteId(null);
    if (res.ok) {
      showToast('Order removed', 'info');
      fetchOrders();
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <h2 style={{ margin: 0 }}>Manage Orders ({orders.length})</h2>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {['All', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
            <button
              key={s}
              className={`nav-cat-btn ${statusFilter === s ? 'nav-cat-btn--active' : ''}`}
              onClick={() => setStatusFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="dashboard-section table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Total</th>
              <th>Paid</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o._id}>
                <td className="font-mono" style={{ fontWeight: 700 }}>#{o._id.substring(0, 8).toUpperCase()}</td>
                <td>{o.user?.name || 'Unknown'}</td>
                <td>{formatDate(o.createdAt)}</td>
                <td className="font-mono" style={{ fontWeight: 700 }}>{formatINR(o.totalPrice)}</td>
                <td>
                  <span style={{ color: o.isPaid ? 'var(--success-color)' : 'var(--warning-color)', fontWeight: 700, fontSize: '0.8rem' }}>
                    {o.isPaid ? 'Paid' : 'Unpaid'}
                  </span>
                </td>
                <td>
                  <select
                    className="form-control"
                    style={{ padding: '5px 8px', fontSize: '0.82rem', width: 'auto' }}
                    value={o.status}
                    onChange={(e) => updateOrder(o._id, { status: e.target.value })}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setInspectOrder(o);
                        setTrackingDraft(o.trackingNumber || '');
                      }}
                      title="Inspect Order"
                    >
                      <Eye size={14} />
                    </button>
                    <button onClick={() => setConfirmDeleteId(o._id)} className="btn btn-danger btn-sm">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  No orders in this status.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {inspectOrder && (
        <Modal title={`Order #${inspectOrder._id.substring(0, 10).toUpperCase()}`} wide onClose={() => setInspectOrder(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              <strong>Ship To:</strong> {inspectOrder.shippingAddress?.fullName} — {inspectOrder.shippingAddress?.address}, {inspectOrder.shippingAddress?.city} ({inspectOrder.shippingAddress?.postalCode}) · {inspectOrder.shippingAddress?.phone}
            </div>
            {inspectOrder.giftNote && (
              <div style={{ padding: '8px 12px', background: 'var(--primary-soft)', borderRadius: '8px', fontSize: '0.85rem' }}>
                <strong>Gift Note:</strong> {inspectOrder.giftNote}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {inspectOrder.orderItems?.map((it, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-color)', borderRadius: '8px', fontSize: '0.86rem' }}>
                  <span>{it.name} × {it.quantity}</span>
                  <strong className="font-mono">{formatINR(it.price * it.quantity)}</strong>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                className="form-control"
                placeholder="Tracking Number (e.g. CHR-BD-123456)"
                value={trackingDraft}
                onChange={(e) => setTrackingDraft(e.target.value)}
              />
              <button className="btn btn-sm" onClick={() => updateOrder(inspectOrder._id, { trackingNumber: trackingDraft })}>
                Save Tracking
              </button>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => updateOrder(inspectOrder._id, { isPaid: !inspectOrder.isPaid })}
              >
                Mark {inspectOrder.isPaid ? 'Unpaid' : 'Paid'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {confirmDeleteId && (
        <ConfirmDialog
          message="Delete this order record permanently?"
          onConfirm={deleteOrder}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </div>
  );
};

// ═══════════════════════════
// 4. COUPONS MANAGEMENT
// ═══════════════════════════
const CouponsAdmin = ({ token }) => {
  const { showToast } = useContext(ToastContext);
  const [coupons, setCoupons] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    discountType: 'percent',
    discountValue: 10,
    minOrderAmount: 5000,
    maxDiscount: 10000,
    isActive: true,
  });

  const fetchCoupons = async () => {
    const res = await fetch('/api/coupons', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setCoupons(await res.json());
  };
  useEffect(() => { fetchCoupons(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(`Coupon ${data.code} created`, 'success');
      setIsOpen(false);
      fetchCoupons();
    } else {
      showToast(data.message || 'Failed to create coupon', 'error');
    }
  };

  const toggleActive = async (c) => {
    await fetch(`/api/coupons/${c._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    fetchCoupons();
  };

  const deleteCoupon = async (id) => {
    await fetch(`/api/coupons/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    showToast('Coupon removed', 'info');
    fetchCoupons();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Ticket size={22} style={{ color: 'var(--primary-color)' }} /> Promo Coupons
        </h2>
        <button className="btn" onClick={() => setIsOpen(true)}>
          <Plus size={16} /> Create Coupon
        </button>
      </div>

      <div className="dashboard-section table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Min Order</th>
              <th>Max Cap</th>
              <th>Redemptions</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c._id}>
                <td className="font-mono" style={{ fontWeight: 700, color: 'var(--primary-color)' }}>{c.code}</td>
                <td>{c.discountType === 'percent' ? `${c.discountValue}%` : formatINR(c.discountValue)}</td>
                <td className="font-mono">{formatINR(c.minOrderAmount)}</td>
                <td className="font-mono">{c.maxDiscount ? formatINR(c.maxDiscount) : '—'}</td>
                <td className="font-mono">{c.usageCount}</td>
                <td>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => toggleActive(c)}
                    style={{ color: c.isActive ? 'var(--success-color)' : 'var(--text-muted)' }}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteCoupon(c._id)}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isOpen && (
        <Modal title="New Promo Code" onClose={() => setIsOpen(false)}>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Coupon Code</label>
              <input className="form-control font-mono" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="FESTIVE15" required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Type</label>
                <select className="form-control" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Discount Value</label>
                <input className="form-control" type="number" min="1" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} required />
              </div>
              <div className="form-group">
                <label>Min Order (₹)</label>
                <input className="form-control" type="number" min="0" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Max Discount Cap (₹, 0 = none)</label>
                <input className="form-control" type="number" min="0" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: Number(e.target.value) })} />
              </div>
            </div>
            <button type="submit" className="btn" style={{ width: '100%' }}>Create Coupon</button>
          </form>
        </Modal>
      )}
    </div>
  );
};

// ═══════════════════════════
// 5. USERS, CATEGORIES, MESSAGES
// ═══════════════════════════
const UsersAdmin = ({ token }) => {
  const { showToast } = useContext(ToastContext);
  const [users, setUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchUsers = async () => {
    const res = await fetch('/api/users', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setUsers(await res.json());
  };
  useEffect(() => { fetchUsers(); }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    const res = await fetch(`/api/users/${editingUser._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: editingUser.name, email: editingUser.email, role: editingUser.role }),
    });
    if (res.ok) {
      showToast('User updated', 'success');
      setEditingUser(null);
      fetchUsers();
    }
  };

  const handleDelete = async () => {
    const res = await fetch(`/api/users/${confirmDeleteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setConfirmDeleteId(null);
    if (res.ok) {
      showToast('User deleted', 'info');
      fetchUsers();
    } else {
      showToast(data.message || 'Could not delete user', 'error');
    }
  };

  return (
    <div>
      <h2 style={{ marginBottom: '18px' }}>Manage Users ({users.length})</h2>
      <div className="dashboard-section table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td className="font-mono">{u._id.substring(0, 8)}</td>
                <td style={{ fontWeight: 600 }}>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '3px 9px', borderRadius: '999px', background: u.role === 'admin' ? 'var(--primary-soft)' : 'var(--surface-subtle)', color: u.role === 'admin' ? 'var(--primary-color)' : 'var(--text-muted)' }}>
                    {u.role.toUpperCase()}
                  </span>
                </td>
                <td>{formatDate(u.createdAt)}</td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => setEditingUser(u)} className="btn btn-outline btn-sm"><Edit2 size={14} /></button>
                    <button onClick={() => setConfirmDeleteId(u._id)} className="btn btn-danger btn-sm"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingUser && (
        <Modal title="Edit User" onClose={() => setEditingUser(null)}>
          <form onSubmit={handleUpdate}>
            <div className="form-group"><label>Name</label><input className="form-control" value={editingUser.name} onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })} required /></div>
            <div className="form-group"><label>Email</label><input className="form-control" type="email" value={editingUser.email} onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })} required /></div>
            <div className="form-group">
              <label>Role</label>
              <select className="form-control" value={editingUser.role} onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button className="btn" style={{ width: '100%' }} type="submit">Save Changes</button>
          </form>
        </Modal>
      )}
      {confirmDeleteId && <ConfirmDialog message="Delete this user account?" onConfirm={handleDelete} onCancel={() => setConfirmDeleteId(null)} />}
    </div>
  );
};

const CategoriesAdmin = ({ token }) => {
  const { showToast } = useContext(ToastContext);
  const [categories, setCategories] = useState([]);
  const [editingCategory, setEditingCategory] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchCategories = async () => {
    const res = await fetch('/api/categories');
    if (res.ok) setCategories(await res.json());
  };
  useEffect(() => { fetchCategories(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const url = editingCategory._id ? `/api/categories/${editingCategory._id}` : '/api/categories';
    const method = editingCategory._id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: editingCategory.name }),
    });
    if (res.ok) {
      showToast('Category saved', 'success');
      setIsModalOpen(false);
      fetchCategories();
    }
  };

  const deleteCategory = async (id) => {
    await fetch(`/api/categories/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    showToast('Category removed', 'info');
    fetchCategories();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
        <h2 style={{ margin: 0 }}>Manage Categories</h2>
        <button className="btn" onClick={() => { setEditingCategory({ name: '' }); setIsModalOpen(true); }}>
          <Plus size={16} /> Add Category
        </button>
      </div>
      <div className="dashboard-section table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead><tr><th>Category Name</th><th>Actions</th></tr></thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c._id}>
                <td style={{ fontWeight: 600 }}>{c.name}</td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => { setEditingCategory({ ...c }); setIsModalOpen(true); }} className="btn btn-outline btn-sm"><Edit2 size={14} /></button>
                    <button onClick={() => deleteCategory(c._id)} className="btn btn-danger btn-sm"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isModalOpen && (
        <Modal title={editingCategory._id ? 'Edit Category' : 'Add Category'} onClose={() => setIsModalOpen(false)}>
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label>Category Name</label>
              <input className="form-control" value={editingCategory.name} onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })} required />
            </div>
            <button className="btn" style={{ width: '100%' }} type="submit">Save Category</button>
          </form>
        </Modal>
      )}
    </div>
  );
};

const MessagesAdmin = ({ token }) => {
  const { showToast } = useContext(ToastContext);
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(null);

  const fetchMessages = async () => {
    const res = await fetch('/api/messages', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setMessages(await res.json());
  };
  useEffect(() => { fetchMessages(); }, []);

  const openMessage = async (msg) => {
    setSelected(msg);
    if (!msg.isRead) {
      await fetch(`/api/messages/${msg._id}/read`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` } });
      fetchMessages();
    }
  };

  const deleteMessage = async (id) => {
    await fetch(`/api/messages/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setSelected(null);
    showToast('Message deleted', 'info');
    fetchMessages();
  };

  return (
    <div>
      <h2 style={{ marginBottom: '18px' }}>Customer Inquiries</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '20px' }}>
        <div className="dashboard-section" style={{ padding: 0, overflow: 'hidden' }}>
          {messages.length === 0 && <p style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>No messages yet.</p>}
          {messages.map((msg) => (
            <div
              key={msg._id}
              onClick={() => openMessage(msg)}
              style={{
                padding: '14px 16px',
                borderBottom: '1px solid var(--border-color)',
                cursor: 'pointer',
                background: selected?._id === msg._id ? 'var(--primary-soft)' : 'transparent',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
              }}
            >
              <div style={{ color: msg.isRead ? 'var(--text-muted)' : 'var(--primary-color)' }}>
                {msg.isRead ? <MailOpen size={17} /> : <Mail size={17} />}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: msg.isRead ? 500 : 700 }}>{msg.name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{msg.subject}</div>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(msg.createdAt)}</span>
            </div>
          ))}
        </div>

        <div className="dashboard-section">
          {selected ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ marginBottom: '4px' }}>{selected.subject}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    From <strong>{selected.name}</strong> ({selected.email})
                  </p>
                </div>
                <button onClick={() => deleteMessage(selected._id)} className="btn btn-danger btn-sm">
                  <Trash2 size={14} /> Delete
                </button>
              </div>
              <hr style={{ borderColor: 'var(--border-color)', marginBottom: '16px' }} />
              <p style={{ lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>{selected.message}</p>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '56px 20px', color: 'var(--text-muted)' }}>
              <Mail size={40} style={{ opacity: 0.3, marginBottom: '10px' }} />
              <p>Select an inquiry to read it</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════
// RETURNS & WARRANTY CLAIMS
// ═══════════════════════════
const ReturnsAdmin = ({ token }) => {
  const { showToast } = useContext(ToastContext);
  const [returns, setReturns] = useState([]);
  const [editing, setEditing] = useState(null);

  const fetchReturns = async () => {
    const res = await fetch('/api/returns', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setReturns(await res.json());
  };
  useEffect(() => { fetchReturns(); }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    const res = await fetch(`/api/returns/${editing._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: editing.status, adminNote: editing.adminNote }),
    });
    if (res.ok) {
      showToast('Return / warranty request updated', 'success');
      setEditing(null);
      fetchReturns();
    } else {
      showToast('Failed to update request', 'error');
    }
  };

  return (
    <div>
      <h2 style={{ marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <RotateCcw size={22} style={{ color: 'var(--primary-color)' }} /> Returns &amp; Warranty Claims ({returns.length})
      </h2>
      <div className="dashboard-section table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Type</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {returns.map((r) => (
              <tr key={r._id}>
                <td className="font-mono" style={{ fontWeight: 700 }}>
                  #{String(r.order?._id || r.order).slice(0, 8).toUpperCase()}
                </td>
                <td>{r.user?.name || 'Customer'}</td>
                <td>{r.requestType}</td>
                <td style={{ maxWidth: '280px' }}>{r.reason}</td>
                <td>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: 'var(--primary-soft)', color: 'var(--primary-color)' }}>
                    {r.status}
                  </span>
                </td>
                <td>
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing({ ...r })}>
                    <Edit2 size={14} /> Review
                  </button>
                </td>
              </tr>
            ))}
            {returns.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  No return or warranty requests yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title={`Manage ${editing.requestType}`} onClose={() => setEditing(null)}>
          <form onSubmit={handleUpdate}>
            <div className="form-group">
              <label>Decision Status</label>
              <select className="form-control" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                <option value="Requested">Requested</option>
                <option value="Approved">Approved</option>
                <option value="Pickup Scheduled">Pickup Scheduled</option>
                <option value="Completed">Completed (Restores Stock on Return)</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div className="form-group">
              <label>Concierge Response Note</label>
              <textarea
                className="form-control"
                rows={3}
                value={editing.adminNote || ''}
                onChange={(e) => setEditing({ ...editing, adminNote: e.target.value })}
                placeholder="Instructions or refund timeline for customer..."
              />
            </div>
            <button type="submit" className="btn" style={{ width: '100%' }}>Update Request</button>
          </form>
        </Modal>
      )}
    </div>
  );
};

// ═══════════════════════════
// MAIN ADMIN ROUTER
// ═══════════════════════════
const AdminDashboard = () => {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/login');
    }
  }, [user, navigate]);

  if (!user || user.role !== 'admin') return null;

  return (
    <div style={{ padding: '28px 0 60px' }}>
      <Routes>
        <Route path="/" element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<OverviewAdmin token={token} />} />
        <Route path="products" element={<ProductsAdmin token={token} />} />
        <Route path="orders" element={<OrdersAdmin token={token} />} />
        <Route path="returns" element={<ReturnsAdmin token={token} />} />
        <Route path="categories" element={<CategoriesAdmin token={token} />} />
        <Route path="coupons" element={<CouponsAdmin token={token} />} />
        <Route path="users" element={<UsersAdmin token={token} />} />
        <Route path="messages" element={<MessagesAdmin token={token} />} />
      </Routes>
    </div>
  );
};

export default AdminDashboard;
