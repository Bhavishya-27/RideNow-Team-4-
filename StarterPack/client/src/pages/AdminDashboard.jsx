import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Car,
  Bus,
  IndianRupee,
  ShieldAlert,
  Sliders,
  Tag
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Loader from '../components/Loader';
import userService from '../services/userService';
import { formatCurrency } from '../utils/formatters';

const AdminDashboard = () => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await userService.getAdminOverview();
        setOverview(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load admin overview');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Administrator Control Center
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Monitor users, driver approvals, fare rules, promotions, payments, and safety alerts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/users">
              <Button size="sm">Driver Approvals</Button>
            </Link>
            <Link to="/admin/fare-rules">
              <Button size="sm" variant="secondary">Fare Rules</Button>
            </Link>
            <Link to="/admin/promotions">
              <Button size="sm" variant="outline">Promotions</Button>
            </Link>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12"><Loader /></div>
        ) : overview && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Total Users</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{overview.totalUsers}</p>
                  </div>
                  <Users className="text-indigo-400" size={24} />
                </div>
              </Card>

              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Drivers (Pending / Approved)</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">
                      <span className="text-amber-400">{overview.pendingDrivers}</span> /{' '}
                      <span className="text-emerald-400">{overview.approvedDrivers}</span>
                    </p>
                  </div>
                  <UserCheck className="text-emerald-400" size={24} />
                </div>
              </Card>

              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Rides (Done / Total)</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">
                      {overview.completedRides} / {overview.totalRides}
                    </p>
                  </div>
                  <Car className="text-sky-400" size={24} />
                </div>
              </Card>

              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Total Revenue</p>
                    <p className="text-2xl font-extrabold text-emerald-400 mt-1">
                      {formatCurrency(overview.totalRevenue)}
                    </p>
                  </div>
                  <IndianRupee className="text-emerald-400" size={24} />
                </div>
              </Card>

              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Registered Buses</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{overview.totalBuses}</p>
                  </div>
                  <Bus className="text-violet-400" size={24} />
                </div>
              </Card>

              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Confirmed Bus Tickets</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{overview.totalBusBookings}</p>
                  </div>
                  <Tag className="text-indigo-400" size={24} />
                </div>
              </Card>

              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Open Safety Alerts</p>
                    <p className="text-2xl font-extrabold text-red-400 mt-1">{overview.openSafetyAlerts}</p>
                  </div>
                  <ShieldAlert className="text-red-400" size={24} />
                </div>
              </Card>

              <Link to="/admin/fare-rules" className="block">
                <Card className="border border-slate-800 hover:border-indigo-500/40 h-full">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs uppercase font-bold text-slate-400">Pricing Rules</p>
                      <p className="text-sm font-semibold text-indigo-400 mt-2">Configure Fares →</p>
                    </div>
                    <Sliders className="text-indigo-400" size={24} />
                  </div>
                </Card>
              </Link>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
