import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Edit, Trash2, Bus } from 'lucide-react';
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
import busService from '../services/busService';

const BUS_TYPES = [
  { value: 'AC Sleeper', label: 'AC Sleeper' },
  { value: 'AC Seater', label: 'AC Seater' },
  { value: 'Non-AC Seater', label: 'Non-AC Seater' },
  { value: 'Volvo Multi-Axle', label: 'Volvo Multi-Axle' }
];

const INITIAL_FORM = {
  busName: '',
  busNumber: '',
  busType: 'AC Seater',
  totalSeats: '40',
  amenities: 'AC, WiFi, Charging Point'
};

const ManageBuses = () => {
  const [buses, setBuses] = useState([]);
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

  const fetchBuses = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await busService.getBuses({ page, limit: 8, search: search || undefined });
      setBuses(res.data?.items || []);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch buses');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchBuses();
  }, [fetchBuses]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setModalError('');
    setModalOpen(true);
  };

  const openEdit = (bus) => {
    setEditing(bus);
    setForm({
      busName: bus.busName,
      busNumber: bus.busNumber,
      busType: bus.busType,
      totalSeats: String(bus.totalSeats),
      amenities: (bus.amenities || []).join(', ')
    });
    setModalError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      setSaving(true);
      const payload = { ...form, totalSeats: Number(form.totalSeats) };
      if (editing) {
        await busService.updateBus(editing._id, payload);
      } else {
        await busService.createBus(payload);
      }
      setModalOpen(false);
      fetchBuses();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to save bus');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await busService.deleteBus(deleteTarget._id);
      setDeleteTarget(null);
      fetchBuses();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete bus');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Manage Buses</h1>
            <p className="text-sm text-slate-400 mt-1">Add, edit, and maintain your bus fleet.</p>
          </div>
          <Button onClick={openCreate} className="flex items-center gap-2 self-start">
            <Plus size={16} /> Add Bus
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
              placeholder="Search by bus name or registration number..."
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12"><Loader /></div>
          ) : buses.length === 0 ? (
            <EmptyState
              icon={Bus}
              title="No buses registered"
              description="Add your first bus to start creating schedules."
              actionText="Add Bus"
              onAction={openCreate}
            />
          ) : (
            <>
              <Table
                headers={['Bus Name', 'Number', 'Type', 'Seats', 'Amenities', 'Actions']}
                data={buses}
                renderRow={(bus) => (
                  <tr key={bus._id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-4 text-sm font-semibold text-slate-100">{bus.busName}</td>
                    <td className="px-6 py-4 text-xs font-mono text-indigo-300">{bus.busNumber}</td>
                    <td className="px-6 py-4"><Badge variant="info">{bus.busType}</Badge></td>
                    <td className="px-6 py-4 text-sm text-slate-300">{bus.totalSeats}</td>
                    <td className="px-6 py-4 text-xs text-slate-400">{(bus.amenities || []).join(', ')}</td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(bus)}>
                          <Edit size={13} />
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleteTarget(bus)}>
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
        title={editing ? 'Edit Bus' : 'Add New Bus'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {modalError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
              {modalError}
            </div>
          )}
          <Input
            label="Bus Name"
            value={form.busName}
            onChange={(e) => setForm({ ...form, busName: e.target.value })}
            placeholder="Deccan Express Gold"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Bus Number"
              value={form.busNumber}
              onChange={(e) => setForm({ ...form, busNumber: e.target.value.toUpperCase() })}
              placeholder="KA01F8801"
              required
            />
            <Input
              label="Total Seats"
              type="number"
              min="10"
              max="60"
              value={form.totalSeats}
              onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
              required
            />
          </div>
          <Select
            label="Bus Type"
            value={form.busType}
            onChange={(e) => setForm({ ...form, busType: e.target.value })}
            options={BUS_TYPES}
            required
          />
          <Input
            label="Amenities (comma separated)"
            value={form.amenities}
            onChange={(e) => setForm({ ...form, amenities: e.target.value })}
            placeholder="AC, WiFi, Charging Point"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Bus'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Bus?"
        message={`Remove ${deleteTarget?.busName} (${deleteTarget?.busNumber}) from fleet?`}
        confirmText="Delete Bus"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default ManageBuses;
