import React, { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import safetyAlertService from '../services/safetyAlertService';
import { formatDateTime, getStatusBadgeVariant } from '../utils/formatters';

const ALERT_TYPES = [
  { value: 'sos', label: 'Emergency SOS' },
  { value: 'route_deviation', label: 'Route Deviation' },
  { value: 'driver_behavior', label: 'Driver / Passenger Behavior' },
  { value: 'vehicle_issue', label: 'Vehicle Breakdown / Issue' },
  { value: 'other', label: 'Other Safety Concern' }
];

const SafetyAlerts = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // New alert modal
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ alertType: 'sos', location: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  // Admin resolution modal
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolveStatus, setResolveStatus] = useState('investigating');
  const [adminNotes, setAdminNotes] = useState('');

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await safetyAlertService.getAlerts({ page, limit: 8 });
      setAlerts(res.data?.items || []);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load safety alerts');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await safetyAlertService.createAlert(form);
      setCreateOpen(false);
      setForm({ alertType: 'sos', location: '', description: '' });
      fetchAlerts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit safety alert');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolveTarget) return;
    try {
      await safetyAlertService.updateAlert(resolveTarget._id, {
        status: resolveStatus,
        adminNotes
      });
      setResolveTarget(null);
      fetchAlerts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update alert');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Safety & SOS Center
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Report emergency incidents or track administrator safety responses.
            </p>
          </div>
          {user?.role !== 'admin' && (
            <Button variant="danger" onClick={() => setCreateOpen(true)} className="flex items-center gap-2 self-start">
              <Plus size={16} /> Trigger SOS / Report Issue
            </Button>
          )}
        </div>

        <Card>
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12"><Loader /></div>
          ) : alerts.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No safety alerts"
              description="Everything looks safe! You can trigger an SOS report anytime if needed."
            />
          ) : (
            <>
              <Table
                headers={['Type', 'Reported By', 'Location & Description', 'Status', 'Admin Notes', 'Date', 'Action']}
                data={alerts}
                renderRow={(a) => (
                  <tr key={a._id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-4">
                      <Badge variant="danger">{a.alertType.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-200">
                      {a.reportedBy?.name}
                      <div className="text-xs text-slate-400">{a.reportedBy?.phone}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300 max-w-xs">
                      <div className="font-semibold text-slate-100">{a.location || 'Unspecified location'}</div>
                      <div className="text-xs text-slate-400">{a.description}</div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={getStatusBadgeVariant(a.status)}>{a.status}</Badge>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">{a.adminNotes || '—'}</td>
                    <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                      {formatDateTime(a.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      {user?.role === 'admin' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setResolveTarget(a);
                            setResolveStatus(a.status);
                            setAdminNotes(a.adminNotes || '');
                          }}
                        >
                          Manage
                        </Button>
                      )}
                    </td>
                  </tr>
                )}
              />
              <Pagination currentPage={page} totalPages={pages} onPageChange={setPage} className="mt-4" />
            </>
          )}
        </Card>
      </div>

      {/* Create Safety Alert Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Trigger Safety / SOS Alert">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select
            label="Alert Type"
            value={form.alertType}
            onChange={(e) => setForm({ ...form, alertType: e.target.value })}
            options={ALERT_TYPES}
            required
          />
          <Input
            label="Current Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="e.g. Silk Board Junction"
          />
          <Textarea
            label="Incident Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe what happened so our safety team can respond immediately..."
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={submitting}>
              {submitting ? 'Sending Alert...' : 'Submit SOS Alert'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Admin Resolve Modal */}
      <Modal
        isOpen={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        title="Update Safety Incident"
      >
        <form onSubmit={handleResolveSubmit} className="space-y-4">
          <Select
            label="Resolution Status"
            value={resolveStatus}
            onChange={(e) => setResolveStatus(e.target.value)}
            options={[
              { value: 'open', label: 'Open' },
              { value: 'investigating', label: 'Investigating' },
              { value: 'resolved', label: 'Resolved' }
            ]}
            required
          />
          <Textarea
            label="Administrator Notes"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Document action taken..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResolveTarget(null)}>Cancel</Button>
            <Button type="submit">Update Alert</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default SafetyAlerts;
