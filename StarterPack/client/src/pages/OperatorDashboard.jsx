import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bus, Route, CalendarClock, Ticket } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Table from '../components/Table';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import busService from '../services/busService';
import busBookingService from '../services/busBookingService';
import { formatCurrency, formatDateTime, getStatusBadgeVariant } from '../utils/formatters';

const OperatorDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [counts, setCounts] = useState({ buses: 0, routes: 0, schedules: 0, bookings: 0 });
  const [recentBookings, setRecentBookings] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [busesRes, routesRes, schedRes, bookRes] = await Promise.all([
          busService.getBuses({ limit: 1 }),
          busService.getRoutes({ limit: 1 }),
          busService.getSchedules({ limit: 1 }),
          busBookingService.getBookings({ limit: 8 })
        ]);
        setCounts({
          buses: busesRes.data?.total || 0,
          routes: routesRes.data?.total || 0,
          schedules: schedRes.data?.total || 0,
          bookings: bookRes.data?.total || 0
        });
        setRecentBookings(bookRes.data?.items || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load operator hub');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Bus Operator Hub
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage your fleet, routes, schedules, and passenger seat bookings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/operator/buses"><Button size="sm">Manage Buses</Button></Link>
            <Link to="/operator/routes"><Button size="sm" variant="secondary">Manage Routes</Button></Link>
            <Link to="/operator/schedules"><Button size="sm" variant="outline">Manage Schedules</Button></Link>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <Loader />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Buses</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{counts.buses}</p>
                  </div>
                  <Bus className="text-indigo-400" size={24} />
                </div>
              </Card>
              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Routes</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{counts.routes}</p>
                  </div>
                  <Route className="text-sky-400" size={24} />
                </div>
              </Card>
              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Schedules</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{counts.schedules}</p>
                  </div>
                  <CalendarClock className="text-amber-400" size={24} />
                </div>
              </Card>
              <Card>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-400">Reservations</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{counts.bookings}</p>
                  </div>
                  <Ticket className="text-emerald-400" size={24} />
                </div>
              </Card>
            </div>

            <Card title="Recent Passenger Reservations">
              {recentBookings.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="Passenger seat bookings for your schedules will appear here."
                />
              ) : (
                <Table
                  headers={['Code', 'Passenger', 'Route & Bus', 'Seats', 'Departure', 'Fare', 'Status']}
                  data={recentBookings}
                  renderRow={(b) => (
                    <tr key={b._id} className="hover:bg-slate-800/30">
                      <td className="px-6 py-4 text-xs font-mono text-indigo-300">{b.bookingCode}</td>
                      <td className="px-6 py-4 text-sm text-slate-200">{b.rider?.name}</td>
                      <td className="px-6 py-4 text-sm text-slate-300">
                        {b.schedule?.route?.origin} → {b.schedule?.route?.destination}
                        <div className="text-xs text-slate-500">{b.schedule?.bus?.busName}</div>
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-200">{b.seats?.join(', ')}</td>
                      <td className="px-6 py-4 text-xs text-slate-400">{formatDateTime(b.schedule?.departureTime)}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-100">{formatCurrency(b.finalFare)}</td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusBadgeVariant(b.status)}>{b.status}</Badge>
                      </td>
                    </tr>
                  )}
                />
              )}
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default OperatorDashboard;
