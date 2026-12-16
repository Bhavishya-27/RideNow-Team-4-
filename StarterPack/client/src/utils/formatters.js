// Shared formatting and status badge mapping helpers

export const formatCurrency = (value) => {
  const num = Number(value || 0);
  return `₹${num.toLocaleString('en-IN')}`;
};

export const formatDateTime = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
};

export const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const getStatusBadgeVariant = (status) => {
  switch (status) {
    case 'completed':
    case 'approved':
    case 'confirmed':
    case 'paid':
    case 'resolved':
      return 'success';
    case 'accepted':
    case 'arrived':
    case 'in_progress':
    case 'scheduled':
    case 'boarding':
    case 'investigating':
      return 'primary';
    case 'requested':
    case 'pending':
    case 'departed':
    case 'unpaid':
      return 'warning';
    case 'cancelled':
    case 'rejected':
    case 'open':
    case 'refunded':
      return 'danger';
    default:
      return 'info';
  }
};
