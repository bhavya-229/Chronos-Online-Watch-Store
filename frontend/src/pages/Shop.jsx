import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import QuickViewModal from '../components/QuickViewModal';
import { usePageTitle } from '../utils/seo';
import {
  X,
  SlidersHorizontal,
  Search,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const PRICE_RANGES = [
  { label: 'Under ₹10,000', value: '0-10000' },
  { label: '₹10,000 – ₹50,000', value: '10000-50000' },
  { label: '₹50,000 – ₹2,50,000', value: '50000-250000' },
  { label: '₹2,50,000 – ₹10,00,000', value: '250000-1000000' },
  { label: 'Above ₹10,00,000', value: '1000000-99999999' },
];

const MOVEMENT_FILTERS = ['Automatic', 'Manual', 'Quartz', 'Smart'];

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [facets, setFacets] = useState({ categories: [], brands: [] });
  const [brandSearch, setBrandSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const activeCategory = searchParams.get('category') || '';
  const activeBrand = searchParams.get('brand') || '';
  const activeMovement = searchParams.get('movement') || '';
  const activePrice = searchParams.get('price') || '';
  const activeSearch = searchParams.get('search') || '';
  const activeInStock = searchParams.get('inStock') === 'true';
  const activeSort = searchParams.get('sort') || 'featured';
  const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);

  usePageTitle(activeCategory || activeBrand || 'Explore Watch Collection');

  const [localSearch, setLocalSearch] = useState(activeSearch);
  useEffect(() => {
    setLocalSearch(activeSearch);
  }, [activeSearch]);

  useEffect(() => {
    fetch('/api/products/filters')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.categories) setFacets(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set('paginate', 'true');
        params.set('page', String(currentPage));
        params.set('limit', '12');
        if (activeCategory) params.set('category', activeCategory);
        if (activeBrand) params.set('brand', activeBrand);
        if (activeMovement) params.set('movement', activeMovement);
        if (activeInStock) params.set('inStock', 'true');
        if (activeSort) params.set('sort', activeSort);
        if (activeSearch) params.set('search', activeSearch);
        if (activePrice) {
          const [min, max] = activePrice.split('-');
          if (min) params.set('minPrice', min);
          if (max) params.set('maxPrice', max);
        }

        const res = await fetch(`/api/products?${params.toString()}`);
        const data = await res.json();
        if (data && Array.isArray(data.products)) {
          setProducts(data.products);
          setTotalProducts(data.totalProducts || 0);
          setTotalPages(data.totalPages || 1);
        } else if (Array.isArray(data)) {
          setProducts(data);
          setTotalProducts(data.length);
          setTotalPages(1);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [activeCategory, activeBrand, activeMovement, activePrice, activeSearch, activeInStock, activeSort, currentPage]);

  const updateParam = (key, value, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (resetPage && key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const toggleMultiBrand = (brandName) => {
    const selected = activeBrand ? activeBrand.split(',').filter(Boolean) : [];
    const exists = selected.includes(brandName);
    const updated = exists ? selected.filter((b) => b !== brandName) : [...selected, brandName];
    updateParam('brand', updated.join(','));
  };

  const clearAll = () => {
    setLocalSearch('');
    setSearchParams({});
  };

  const selectedBrands = activeBrand ? activeBrand.split(',').filter(Boolean) : [];
  const filteredBrands = facets.brands.filter((b) =>
    b.name.toLowerCase().includes(brandSearch.toLowerCase())
  );

  const priceLabel = PRICE_RANGES.find((p) => p.value === activePrice)?.label || activePrice;
  const activeFilters = [
    activeCategory && { key: 'category', label: activeCategory },
    activeBrand && { key: 'brand', label: `Brands: ${activeBrand}` },
    activeMovement && { key: 'movement', label: `Movement: ${activeMovement}` },
    activePrice && { key: 'price', label: priceLabel },
    activeInStock && { key: 'inStock', label: 'In Stock Only' },
    activeSearch && { key: 'search', label: `"${activeSearch}"` },
  ].filter(Boolean);

  return (
    <div className="shop-layout">
      {/* Left Sidebar Filters */}
      <aside className={`shop-sidebar ${mobileFiltersOpen ? 'shop-sidebar--mobile-open' : ''}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <SlidersHorizontal size={17} style={{ color: 'var(--primary-color)' }} /> Refine Watches
          </h3>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {activeFilters.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                style={{ background: 'none', border: 'none', color: 'var(--danger-color)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Reset
              </button>
            )}
            {mobileFiltersOpen && (
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="modal-close"
              >
                <X size={20} />
              </button>
            )}
          </div>
        </div>

        {/* Search inside Shop */}
        <div className="filter-group">
          <div className="filter-group-title">Search</div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam('search', localSearch.trim());
            }}
            style={{ display: 'flex', gap: '6px' }}
          >
            <input
              type="text"
              className="form-control"
              placeholder="Model, brand, SKU..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              style={{ padding: '8px 10px', fontSize: '0.84rem' }}
            />
            <button type="submit" className="btn btn-sm" aria-label="Search">
              <Search size={14} />
            </button>
          </form>
        </div>

        {/* Categories */}
        <div className="filter-group">
          <div className="filter-group-title">Category</div>
          <label className="filter-check-row">
            <span>
              <input
                type="radio"
                name="cat"
                checked={!activeCategory}
                onChange={() => updateParam('category', '')}
                style={{ marginRight: '8px' }}
              />
              All Categories
            </span>
          </label>
          {facets.categories.map((cat) => (
            <label key={cat.name} className="filter-check-row">
              <span>
                <input
                  type="radio"
                  name="cat"
                  checked={activeCategory === cat.name}
                  onChange={() => updateParam('category', cat.name)}
                  style={{ marginRight: '8px' }}
                />
                {cat.name}
              </span>
              <span className="filter-count">{cat.count}</span>
            </label>
          ))}
        </div>

        {/* Movement */}
        <div className="filter-group">
          <div className="filter-group-title">Movement</div>
          {MOVEMENT_FILTERS.map((mov) => (
            <label key={mov} className="filter-check-row">
              <span>
                <input
                  type="checkbox"
                  checked={activeMovement === mov}
                  onChange={() => updateParam('movement', activeMovement === mov ? '' : mov)}
                  style={{ marginRight: '8px' }}
                />
                {mov}
              </span>
            </label>
          ))}
        </div>

        {/* Price */}
        <div className="filter-group">
          <div className="filter-group-title">Price Range</div>
          <label className="filter-check-row">
            <span>
              <input
                type="radio"
                name="price"
                checked={!activePrice}
                onChange={() => updateParam('price', '')}
                style={{ marginRight: '8px' }}
              />
              Any Price
            </span>
          </label>
          {PRICE_RANGES.map((pr) => (
            <label key={pr.value} className="filter-check-row">
              <span>
                <input
                  type="radio"
                  name="price"
                  checked={activePrice === pr.value}
                  onChange={() => updateParam('price', pr.value)}
                  style={{ marginRight: '8px' }}
                />
                {pr.label}
              </span>
            </label>
          ))}
        </div>

        {/* Brands */}
        <div className="filter-group">
          <div className="filter-group-title">Brand</div>
          <input
            type="text"
            className="form-control"
            placeholder="Filter brands..."
            value={brandSearch}
            onChange={(e) => setBrandSearch(e.target.value)}
            style={{ padding: '7px 10px', fontSize: '0.8rem', marginBottom: '10px' }}
          />
          <div style={{ maxHeight: '210px', overflowY: 'auto', paddingRight: '4px' }}>
            {filteredBrands.map((b) => (
              <label key={b.name} className="filter-check-row">
                <span>
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(b.name)}
                    onChange={() => toggleMultiBrand(b.name)}
                    style={{ marginRight: '8px' }}
                  />
                  {b.name}
                </span>
                <span className="filter-count">{b.count}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Availability */}
        <div className="filter-group">
          <label className="filter-check-row" style={{ fontWeight: 600 }}>
            <span>
              <input
                type="checkbox"
                checked={activeInStock}
                onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
                style={{ marginRight: '8px' }}
              />
              In Stock Only
            </span>
          </label>
        </div>

        {mobileFiltersOpen && (
          <button
            className="btn"
            style={{ width: '100%', marginTop: '16px' }}
            onClick={() => setMobileFiltersOpen(false)}
          >
            Show {totalProducts} Watches
          </button>
        )}
      </aside>

      {/* Main Content */}
      <div>
        <div style={{ marginBottom: '18px' }}>
          <h1 className="font-display" style={{ fontSize: '2.2rem', marginBottom: '4px' }}>
            {activeCategory || activeBrand || (activeSearch ? `Results for "${activeSearch}"` : 'All Timepieces')}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {loading ? 'Searching collection...' : `${totalProducts} authenticated watches available`}
          </p>
        </div>

        {/* Toolbar */}
        <div className="shop-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              className="btn btn-outline btn-sm mobile-filter-trigger"
              onClick={() => setMobileFiltersOpen(true)}
            >
              <SlidersHorizontal size={14} /> Filters ({activeFilters.length})
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {activeFilters.map((f) => (
                <span
                  key={f.key}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 11px',
                    borderRadius: '999px',
                    background: 'var(--primary-soft)',
                    border: '1px solid var(--primary-border)',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                  }}
                >
                  {f.label}
                  <button
                    onClick={() => updateParam(f.key, '')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', color: 'var(--text-muted)' }}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
              {activeFilters.length > 1 && (
                <button
                  onClick={clearAll}
                  style={{ background: 'none', border: 'none', color: 'var(--danger-color)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
            <select
              className="form-control"
              value={activeSort}
              onChange={(e) => updateParam('sort', e.target.value)}
              style={{ width: 'auto', padding: '7px 12px', fontSize: '0.84rem' }}
              aria-label="Sort watches"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Newest Arrivals</option>
            </select>

            <div style={{ display: 'flex', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="nav-icon-btn"
                style={{
                  borderRadius: 0,
                  background: viewMode === 'grid' ? 'var(--primary-soft)' : 'transparent',
                  color: viewMode === 'grid' ? 'var(--primary-color)' : 'var(--text-muted)',
                }}
                title="Grid View"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="nav-icon-btn"
                style={{
                  borderRadius: 0,
                  background: viewMode === 'list' ? 'var(--primary-soft)' : 'transparent',
                  color: viewMode === 'list' ? 'var(--primary-color)' : 'var(--text-muted)',
                }}
                title="List View"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Product Grid / List */}
        {loading ? (
          <div className="loading-grid">
            {[...Array(6)].map((_, i) => <div key={i} className="skeleton-card" />)}
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '8px' }}>
              No watches match your filters
            </p>
            <p style={{ fontSize: '0.9rem', marginBottom: '20px' }}>
              Try broadening your price range or clearing active filters.
            </p>
            <button className="btn" onClick={clearAll}>Clear All Filters</button>
          </div>
        ) : (
          <div className={viewMode === 'list' ? 'product-list' : 'product-grid'}>
            {products.map((p) => (
              <ProductCard
                key={p._id}
                product={p}
                view={viewMode}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="pagination-bar">
            <button
              className="page-btn"
              disabled={currentPage <= 1}
              onClick={() => updateParam('page', String(currentPage - 1), false)}
            >
              <ChevronLeft size={16} />
            </button>
            {[...Array(totalPages)].map((_, idx) => {
              const pNum = idx + 1;
              return (
                <button
                  key={pNum}
                  className={`page-btn ${currentPage === pNum ? 'page-btn--active' : ''}`}
                  onClick={() => updateParam('page', String(pNum), false)}
                >
                  {pNum}
                </button>
              );
            })}
            <button
              className="page-btn"
              disabled={currentPage >= totalPages}
              onClick={() => updateParam('page', String(currentPage + 1), false)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default Shop;
