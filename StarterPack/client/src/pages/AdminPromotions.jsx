import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Edit, Trash2, Tag } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Input from '../components/Input';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import promotionService from '../services/promotionService';
import { formatDate } from '../utils/formatters';

const INITIAL_FORM = {
  code: '',
  title: '',
  description: '',
  applicableTo: 'all',
  discountType: 'percentage',
  discountValue: '15',
  maxDiscount: '100',
  minOrderAmount: '50',
  validUntil: ''
};

const AdminPromotions = () => {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchPromotions = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await promotionService.getPromotions({ page, limit: 8, search: search || undefined });
      setPromos(res.data?.items || []);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load promotions');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchPromotions();
  }, [fetchPromotions]);

  const openCreate = () => {
    setEditing(null);
    setModalError('');
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setForm({ ...INITIAL_FORM, validUntil: nextMonth });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setModalError('');
    setForm({
      code: p.code,
      title: p.title,
      description: p.description || '',
      applicableTo: p.applicableTo,
      discountType: p.discountType,
      discountValue: String(p.discountValue),
      maxDiscount: String(p.maxDiscount),
      minOrderAmount: String(p.minOrderAmount),
      validUntil: p.validUntil ? new Date(p.validUntil).toISOString().split('T')[0] : ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      setSaving(true);
      const payload = {
        ...form,
        discountValue: Number(form.discountValue),
        maxDiscount: Number(form.maxDiscount),
        minOrderAmount: Number(form.minOrderAmount)
      };
      if (editing) {
        await promotionService.updatePromotion(editing._id, payload);
      } else {
        await promotionService.createPromotion(payload);
      }
      setModalOpen(false);
      fetchPromotions();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to save promotion');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p) => {
    try {
      await promotionService.updatePromotion(p._id, { isActive: !p.isActive });
      fetchPromotions();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle promotion');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await promotionService.deletePromotion(deleteTarget._id);
      setDeleteTarget(null);
      fetchPromotions();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete promotion');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Promotions & Coupons</h1>
            <p className="text-sm text-slate-400 mt-1">Create and manage discount codes for rides and bus tickets.</p>
          </div>
          <Button onClick={openCreate} className="flex items-center gap-2 self-start">
            <Plus size={16} /> New Promo Code
          </Button>
        </div>

        <Card>
          <div className="mb-4">
            <SearchBar
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search promo code or title..."
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12"><Loader /></div>
          ) : promos.length === 0 ? (
            <EmptyState
              icon={Tag}
              title="No promotions created"
              description="Add a promo code to reward riders."
              actionText="Create Promo"
              onAction={openCreate}
            />
          ) : (
            <>
              <Table
                headers={['Code', 'Title', 'Scope', 'Discount', 'Valid Until', 'Status', 'Actions']}
                data={promos}
                renderRow={(p) => (
                  <tr key={p._id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-4 font-mono font-extrabold text-indigo-300 text-sm">{p.code}</td>
                    <td className="px-6 py-4 text-sm text-slate-200">{p.title}</td>
                    <td className="px-6 py-4"><Badge variant="info">{p.applicableTo}</Badge></td>
                    <td className="px-6 py-4 text-sm text-slate-200">
                      {p.discountType === 'percentage' ? `${p.discountValue}%` : `₹${p.discountValue}`}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">{formatDate(p.validUntil)}</td>
                    <td className="px-6 py-4">
                      <button type="button" onClick={() => handleToggleActive(p)}>
                        <Badge variant={p.isActive ? 'success' : 'secondary'}>
                          {p.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                          <Edit size={13} />
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleteTarget(p)}>
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
              />
              <Pagination currentPage={page} totalPages={pages} onPageChange={setPage} className="mt-4" />
            </>
          )}
        </Card>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Promotion' : 'Create Promotion'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {modalError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
              {modalError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Promo Code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="RIDE25"
              required
            />
            <Select
              label="Applicable To"
              value={form.applicableTo}
              onChange={(e) => setForm({ ...form, applicableTo: e.target.value })}
              options={[
                { value: 'all', label: 'All Bookings' },
                { value: 'ride', label: 'Local Rides Only' },
                { value: 'bus', label: 'Bus Tickets Only' }
              ]}
              required
            />
          </div>
          <Input
            label="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="25% Off Weekend Rides"
            required
          />
          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short details for riders"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Discount Type"
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              options={[
                { value: 'percentage', label: 'Percentage (%)' },
                { value: 'flat', label: 'Flat Amount (₹)' }
              ]}
              required
            />
            <Input
              label="Discount Value"
              type="number"
              min="1"
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Max Discount (₹)"
              type="number"
              min="0"
              value={form.maxDiscount}
              onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
            />
            <Input
              label="Min Order (₹)"
              type="number"
              min="0"
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
            />
            <Input
              label="Valid Until"
              type="date"
              value={form.validUntil}
              onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Promotion'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Promotion?"
        message={`Delete promo code ${deleteTarget?.code}?`}
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default AdminPromotions;
