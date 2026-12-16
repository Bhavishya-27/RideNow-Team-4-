import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Edit, Trash2, CalendarClock } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Input from '../components/Input';
import Select from '../components/Select';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import busService from '../services/busService';
import { formatCurrency, formatDateTime, getStatusBadgeVariant } from '../utils/formatters';

const STATUS_OPTIONS = [
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'boarding', label: 'Boarding' },
  { value: 'departed', label: 'Departed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' }
];

const ManageSchedules = () => {
  const [schedules, setSchedules] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    bus: '',
    route: '',
    departureTime: '',
    arrivalTime: '',
    farePerSeat: '450',
    status: 'scheduled'
  });
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [schedRes, busRes, routeRes] = await Promise.all([
        busService.getSchedules({ page, limit: 8 }),
        busService.getBuses({ limit: 50 }),
        busService.getRoutes({ limit: 50 })
      ]);
      setSchedules(schedRes.data?.items || []);
      setPages(schedRes.data?.pages || 1);
      setBuses(busRes.data?.items || []);
      setRoutes(routeRes.data?.items || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load schedules');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const toLocalDateTimeInput = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const openCreate = () => {
    setEditing(null);
    setModalError('');
    setForm({
      bus: buses[0]?._id || '',
      route: routes[0]?._id || '',
      departureTime: '',
      arrivalTime: '',
      farePerSeat: '450',
      status: 'scheduled'
    });
    setModalOpen(true);
  };

  const openEdit = (sched) => {
    setEditing(sched);
    setModalError('');
    setForm({
      bus: sched.bus?._id || '',
      route: sched.route?._id || '',
      departureTime: toLocalDateTimeInput(sched.departureTime),
      arrivalTime: toLocalDateTimeInput(sched.arrivalTime),
      farePerSeat: String(sched.farePerSeat),
      status: sched.status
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
        farePerSeat: Number(form.farePerSeat)
      };
      if (editing) {
        await busService.updateSchedule(editing._id, payload);
      } else {
        await busService.createSchedule(payload);
      }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to save schedule');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await busService.deleteSchedule(deleteTarget._id);
      setDeleteTarget(null);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete schedule');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Manage Bus Schedules</h1>
            <p className="text-sm text-slate-400 mt-1">Assign buses to routes with departure timings and seat fares.</p>
          </div>
          <Button onClick={openCreate} className="flex items-center gap-2 self-start">
            <Plus size={16} /> Add Schedule
          </Button>
        </div>

        <Card>
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12"><Loader /></div>
          ) : schedules.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No schedules yet"
              description="Create a schedule by linking one of your buses and routes."
              actionText="Add Schedule"
              onAction={openCreate}
            />
          ) : (
            <>
              <Table
                headers={['Bus', 'Route', 'Departure', 'Fare', 'Booked Seats', 'Status', 'Actions']}
                data={schedules}
                renderRow={(s) => (
                  <tr key={s._id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-4 text-sm font-semibold text-slate-100">
                      {s.bus?.busName}
                      <div className="text-xs text-slate-400 font-mono">{s.bus?.busNumber}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-200">
                      {s.route?.origin} → {s.route?.destination}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300 whitespace-nowrap">
                      {formatDateTime(s.departureTime)}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-100">
                      {formatCurrency(s.farePerSeat)}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300">
                      {s.bookedSeats?.length || 0} / {s.bus?.totalSeats || 40}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={getStatusBadgeVariant(s.status)}>{s.status}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(s)}>
                          <Edit size={13} />
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleteTarget(s)}>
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
        title={editing ? 'Edit Bus Schedule' : 'Create Bus Schedule'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {modalError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
              {modalError}
            </div>
          )}
          {!editing && (buses.length === 0 || routes.length === 0) && (
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs px-3 py-2 rounded-lg">
              You need at least one bus and one route before creating a schedule.
            </div>
          )}
          {!editing && (
            <>
              <Select
                label="Select Bus"
                value={form.bus}
                onChange={(e) => setForm({ ...form, bus: e.target.value })}
                options={buses.map((b) => ({ value: b._id, label: `${b.busName} (${b.busNumber})` }))}
                required
              />
              <Select
                label="Select Route"
                value={form.route}
                onChange={(e) => setForm({ ...form, route: e.target.value })}
                options={routes.map((r) => ({ value: r._id, label: `${r.origin} → ${r.destination}` }))}
                required
              />
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Departure Time"
              type="datetime-local"
              value={form.departureTime}
              onChange={(e) => setForm({ ...form, departureTime: e.target.value })}
              required
            />
            <Input
              label="Arrival Time"
              type="datetime-local"
              value={form.arrivalTime}
              onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Fare Per Seat (₹)"
              type="number"
              min="1"
              value={form.farePerSeat}
              onChange={(e) => setForm({ ...form, farePerSeat: e.target.value })}
              required
            />
            {editing && (
              <Select
                label="Schedule Status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                options={STATUS_OPTIONS}
                required
              />
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Schedule'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Schedule?"
        message="This will permanently remove this bus schedule."
        confirmText="Delete Schedule"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default ManageSchedules;
