import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Edit, Trash2, Route } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Button from '../components/Button';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Input from '../components/Input';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import busService from '../services/busService';

const INITIAL_FORM = {
  routeName: '',
  origin: '',
  destination: '',
  stops: '',
  distanceKm: '150',
  estimatedDuration: '3h 30m'
};

const ManageRoutes = () => {
  const [routes, setRoutes] = useState([]);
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

  const fetchRoutes = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await busService.getRoutes({ page, limit: 8, search: search || undefined });
      setRoutes(res.data?.items || []);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load routes');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setModalError('');
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      routeName: r.routeName,
      origin: r.origin,
      destination: r.destination,
      stops: (r.stops || []).join(', '),
      distanceKm: String(r.distanceKm),
      estimatedDuration: r.estimatedDuration
    });
    setModalError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      setSaving(true);
      const payload = { ...form, distanceKm: Number(form.distanceKm) };
      if (editing) {
        await busService.updateRoute(editing._id, payload);
      } else {
        await busService.createRoute(payload);
      }
      setModalOpen(false);
      fetchRoutes();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to save route');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await busService.deleteRoute(deleteTarget._id);
      setDeleteTarget(null);
      fetchRoutes();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete route');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Manage Bus Routes</h1>
            <p className="text-sm text-slate-400 mt-1">Define origin, destination, intermediate stops, and duration.</p>
          </div>
          <Button onClick={openCreate} className="flex items-center gap-2 self-start">
            <Plus size={16} /> Add Route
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
              placeholder="Search route, origin, or destination..."
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12"><Loader /></div>
          ) : routes.length === 0 ? (
            <EmptyState
              icon={Route}
              title="No routes defined"
              description="Create your first bus route to schedule departures."
              actionText="Add Route"
              onAction={openCreate}
            />
          ) : (
            <>
              <Table
                headers={['Route Name', 'Origin → Destination', 'Stops', 'Distance', 'Duration', 'Actions']}
                data={routes}
                renderRow={(r) => (
                  <tr key={r._id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-4 text-sm font-semibold text-slate-100">{r.routeName}</td>
                    <td className="px-6 py-4 text-sm text-indigo-300 font-medium">
                      {r.origin} → {r.destination}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">{(r.stops || []).join(', ') || 'Direct'}</td>
                    <td className="px-6 py-4 text-sm text-slate-300">{r.distanceKm} km</td>
                    <td className="px-6 py-4 text-sm text-slate-300">{r.estimatedDuration}</td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(r)}>
                          <Edit size={13} />
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>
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
        title={editing ? 'Edit Bus Route' : 'Create Bus Route'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {modalError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
              {modalError}
            </div>
          )}
          <Input
            label="Route Name"
            value={form.routeName}
            onChange={(e) => setForm({ ...form, routeName: e.target.value })}
            placeholder="Bengaluru to Mysuru Highway"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Origin City"
              value={form.origin}
              onChange={(e) => setForm({ ...form, origin: e.target.value })}
              placeholder="Bengaluru"
              required
            />
            <Input
              label="Destination City"
              value={form.destination}
              onChange={(e) => setForm({ ...form, destination: e.target.value })}
              placeholder="Mysuru"
              required
            />
          </div>
          <Input
            label="Stops (comma separated)"
            value={form.stops}
            onChange={(e) => setForm({ ...form, stops: e.target.value })}
            placeholder="Kengeri, Ramanagara, Mandya"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Distance (km)"
              type="number"
              min="1"
              value={form.distanceKm}
              onChange={(e) => setForm({ ...form, distanceKm: e.target.value })}
              required
            />
            <Input
              label="Estimated Duration"
              value={form.estimatedDuration}
              onChange={(e) => setForm({ ...form, estimatedDuration: e.target.value })}
              placeholder="3h 15m"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Route'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Route?"
        message={`Delete route "${deleteTarget?.routeName}"?`}
        confirmText="Delete Route"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default ManageRoutes;
