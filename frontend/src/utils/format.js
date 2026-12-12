export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const calcDiscountPercent = (price, originalPrice) => {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
};

export const ORDER_STATUS_CONFIG = {
  Pending: { color: '#d97706', bg: 'rgba(217, 119, 6, 0.14)', label: 'Pending' },
  Processing: { color: '#d97706', bg: 'rgba(217, 119, 6, 0.14)', label: 'Processing' },
  Shipped: { color: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)', label: 'Shipped' },
  Delivered: { color: '#059669', bg: 'rgba(5, 150, 105, 0.14)', label: 'Delivered' },
  Cancelled: { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.14)', label: 'Cancelled' },
};
