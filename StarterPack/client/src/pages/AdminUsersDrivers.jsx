import React, { useEffect, useState, useCallback } from 'react';
import { ExternalLink, CheckCircle, XCircle, Power } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import userService from '../services/userService';
import driverService from '../services/driverService';
import { getStatusBadgeVariant } from '../utils/formatters';

const AdminUsersDrivers = () => {
  const [tab, setTab] = useState('drivers');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Drivers tab state
  const [drivers, setDrivers] = useState([]);
  const [driverStatus, setDriverStatus] = useState('');
  const [driverSearch, setDriverSearch] = useState('');
  const [driverPage, setDriverPage] = useState(1);
  const [driverPages, setDriverPages] = useState(1);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Users tab state
  const [users, setUsers] = useState([]);
  const [userRole, setUserRole] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userPages, setUserPages] = useState(1);

  const fetchDrivers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await driverService.getDrivers({
        page: driverPage,
        limit: 8,
        approvalStatus: driverStatus || undefined,
        search: driverSearch || undefined
      });
      setDrivers(res.data?.items || []);
      setDriverPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load drivers');
    } finally {
      setLoading(false);
    }
  }, [driverPage, driverStatus, driverSearch]);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await userService.getUsers({
        page: userPage,
        limit: 8,
        role: userRole || undefined,
        search: userSearch || undefined
      });
      setUsers(res.data?.items || []);
      setUserPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [userPage, userRole, userSearch]);

  useEffect(() => {
    if (tab === 'drivers') {
      fetchDrivers();
    } else {
      fetchUsers();
    }
  }, [tab, fetchDrivers, fetchUsers]);

  const handleApproveDriver = async (driverId) => {
    try {
      await driverService.updateApproval(driverId, 'approved');
      fetchDrivers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve driver');
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      await driverService.updateApproval(rejectTarget._id, 'rejected', rejectReason);
      setRejectTarget(null);
      setRejectReason('');
      fetchDrivers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject driver');
    }
  };

  const handleToggleUser = async (u) => {
    try {
      await userService.toggleUserStatus(u._id, !u.isActive);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status');
    }
  };

  const apiRoot = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Users & Driver Verification
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Approve driver licences/vehicles and manage platform user accounts.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant={tab === 'drivers' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('drivers')}>
              Drivers & Vehicles
            </Button>
            <Button variant={tab === 'users' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('users')}>
              All Users
            </Button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {tab === 'drivers' ? (
          <Card>
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <SearchBar
                value={driverSearch}
                onChange={(e) => {
                  setDriverSearch(e.target.value);
                  setDriverPage(1);
                }}
                placeholder="Search licence, vehicle model, or number..."
                className="flex-1"
              />
              <Select
                value={driverStatus}
                onChange={(e) => {
                  setDriverStatus(e.target.value);
                  setDriverPage(1);
                }}
                options={[
                  { value: 'pending', label: 'Pending' },
                  { value: 'approved', label: 'Approved' },
                  { value: 'rejected', label: 'Rejected' }
                ]}
                placeholder="All Approvals"
                className="sm:w-48"
              />
            </div>

            {loading ? (
              <div className="py-12"><Loader /></div>
            ) : drivers.length === 0 ? (
              <EmptyState title="No driver profiles found" description="Try clearing filters." />
            ) : (
              <>
                <Table
                  headers={['Driver', 'Vehicle', 'Licence', 'Status', 'Availability', 'Actions']}
                  data={drivers}
                  renderRow={(d) => (
                    <tr key={d._id} className="hover:bg-slate-800/30">
                      <td className="px-6 py-4 text-sm text-slate-100">
                        <div className="font-semibold">{d.user?.name}</div>
                        <div className="text-xs text-slate-400">{d.user?.email}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-200">
                        <span className="uppercase font-bold text-indigo-300">{d.vehicleType}</span> • {d.vehicleModel}
                        <div className="text-xs font-mono text-slate-400">{d.vehicleNumber}</div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        <div className="font-mono">{d.licenseNumber}</div>
                        {d.licenseDocument && (
                          <a
                            href={`${apiRoot}${d.licenseDocument}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-400 hover:underline mt-0.5"
                          >
                            View Doc <ExternalLink size={11} />
                          </a>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusBadgeVariant(d.approvalStatus)}>{d.approvalStatus}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={d.isAvailable ? 'success' : 'secondary'}>
                          {d.isAvailable ? 'Online' : 'Offline'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {d.approvalStatus !== 'approved' && (
                            <Button size="sm" variant="success" onClick={() => handleApproveDriver(d._id)}>
                              <CheckCircle size={13} className="mr-1" /> Approve
                            </Button>
                          )}
                          {d.approvalStatus !== 'rejected' && (
                            <Button size="sm" variant="danger" onClick={() => setRejectTarget(d)}>
                              <XCircle size={13} className="mr-1" /> Reject
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                />
                <Pagination currentPage={driverPage} totalPages={driverPages} onPageChange={setDriverPage} className="mt-4" />
              </>
            )}
          </Card>
        ) : (
          <Card>
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <SearchBar
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                placeholder="Search name, email, or phone..."
                className="flex-1"
              />
              <Select
                value={userRole}
                onChange={(e) => {
                  setUserRole(e.target.value);
                  setUserPage(1);
                }}
                options={[
                  { value: 'user', label: 'Rider' },
                  { value: 'driver', label: 'Driver' },
                  { value: 'bus_operator', label: 'Bus Operator' },
                  { value: 'admin', label: 'Admin' }
                ]}
                placeholder="All Roles"
                className="sm:w-48"
              />
            </div>

            {loading ? (
              <div className="py-12"><Loader /></div>
            ) : users.length === 0 ? (
              <EmptyState title="No users found" description="Try adjusting your search filters." />
            ) : (
              <>
                <Table
                  headers={['Name', 'Email', 'Phone', 'Role', 'Account State', 'Action']}
                  data={users}
                  renderRow={(u) => (
                    <tr key={u._id} className="hover:bg-slate-800/30">
                      <td className="px-6 py-4 text-sm font-semibold text-slate-100">{u.name}</td>
                      <td className="px-6 py-4 text-sm text-slate-300">{u.email}</td>
                      <td className="px-6 py-4 text-xs text-slate-400">{u.phone || '—'}</td>
                      <td className="px-6 py-4"><Badge variant="primary">{u.role}</Badge></td>
                      <td className="px-6 py-4">
                        <Badge variant={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        {u.role !== 'admin' && (
                          <Button
                            size="sm"
                            variant={u.isActive ? 'danger' : 'success'}
                            onClick={() => handleToggleUser(u)}
                          >
                            <Power size={13} className="mr-1" />
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  )}
                />
                <Pagination currentPage={userPage} totalPages={userPages} onPageChange={setUserPage} className="mt-4" />
              </>
            )}
          </Card>
        )}
      </div>

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Driver — ${rejectTarget?.user?.name || ''}`}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <Textarea
            label="Reason for Rejection"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Driving licence expired or unclear document"
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger">Confirm Rejection</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default AdminUsersDrivers;
