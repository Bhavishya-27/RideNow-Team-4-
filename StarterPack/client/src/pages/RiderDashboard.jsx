import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Car, Bus, CreditCard, ShieldAlert, Tag, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import rideService from '../services/rideService';
import busBookingService from '../services/busBookingService';
import promotionService from '../services/promotionService';
import { formatCurrency, formatDateTime, getStatusBadgeVariant } from '../utils/formatters';

const RiderDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recentRides, setRecentRides] = useState([]);
  const [busTickets, setBusTickets] = useState([]);
  const [promos, setPromos] = useState([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const [ridesRes, busRes, promoRes] = await Promise.all([
          rideService.getRides({ limit: 5 }),
          busBookingService.getBookings({ limit: 5 }),
          promotionService.getPromotions({ limit: 4 })
        ]);
        setRecentRides(ridesRes.data?.items || []);
        setBusTickets(busRes.data?.items || []);
        setPromos(promoRes.data?.items || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Welcome back, {user?.name}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Book instant local rides or reserve intercity bus seats from one hub.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/rides/book">
              <Button className="flex items-center gap-2">
                <Car size={16} />
                <span>Book a Ride</span>
              </Button>
            </Link>
            <Link to="/buses/search">
              <Button variant="secondary" className="flex items-center gap-2">
                <Bus size={16} />
                <span>Search Buses</span>
              </Button>
            </Link>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Quick Action Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Local Rides</p>
                <p className="text-2xl font-bold text-slate-100 mt-1">{recentRides.length}</p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
                <Car size={22} />
              </div>
            </div>
          </Card>

          <Card className="border border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Bus Tickets</p>
                <p className="text-2xl font-bold text-slate-100 mt-1">{busTickets.length}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                <Bus size={22} />
              </div>
            </div>
          </Card>

          <Link to="/payments" className="block">
            <Card className="border border-slate-800 hover:border-indigo-500/40">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Invoices</p>
                  <p className="text-sm font-semibold text-indigo-400 mt-2 flex items-center gap-1">
                    View Payments <ArrowRight size={14} />
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-sky-500/10 text-sky-400">
                  <CreditCard size={22} />
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/safety" className="block">
            <Card className="border border-slate-800 hover:border-red-500/40">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Safety Center</p>
                  <p className="text-sm font-semibold text-red-400 mt-2 flex items-center gap-1">
                    SOS & Help <ArrowRight size={14} />
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-red-500/10 text-red-400">
                  <ShieldAlert size={22} />
                </div>
              </div>
            </Card>
          </Link>
        </div>

        {loading ? (
          <div className="py-12">
            <Loader />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Rides */}
            <div className="lg:col-span-2">
              <Card
                title="Recent Local Rides"
                subtitle="Track status or pay pending fares."
                footer={
                  <Link to="/rides" className="text-xs font-semibold text-indigo-400 hover:underline">
                    View all rides →
                  </Link>
                }
              >
                {recentRides.length === 0 ? (
                  <EmptyState
                    title="No rides yet"
                    description="Book a bike, auto, or cab in seconds."
                    actionText="Book First Ride"
                    onAction={() => navigate('/rides/book')}
                  />
                ) : (
                  <div className="space-y-3">
                    {recentRides.map((ride) => (
                      <div
                        key={ride._id}
                        className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {ride.vehicleType}
                            </span>
                            <Badge variant={getStatusBadgeVariant(ride.status)}>{ride.status}</Badge>
                            <Badge variant={getStatusBadgeVariant(ride.paymentStatus)}>
                              {ride.paymentStatus}
                            </Badge>
                          </div>
                          <p className="text-sm font-semibold text-slate-100 mt-2">
                            {ride.pickup?.address} → {ride.destination?.address}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {formatDateTime(ride.createdAt)} • {ride.distanceKm} km
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-lg font-bold text-slate-100">{formatCurrency(ride.fare)}</p>
                          {ride.driver && (
                            <p className="text-xs text-slate-400">Driver: {ride.driver.name}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Active Promo Codes */}
            <div>
              <Card title="Active Offers & Promos" subtitle="Apply at checkout to save.">
                {promos.length === 0 ? (
                  <p className="text-sm text-slate-400">No active promotions right now.</p>
                ) : (
                  <div className="space-y-3">
                    {promos.map((promo) => (
                      <div
                        key={promo._id}
                        className="p-3.5 rounded-lg bg-indigo-950/30 border border-indigo-500/20 space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-indigo-300 bg-indigo-500/20 px-2.5 py-1 rounded">
                            <Tag size={12} /> {promo.code}
                          </span>
                          <Badge variant="info">{promo.applicableTo}</Badge>
                        </div>
                        <p className="text-sm font-semibold text-slate-100 pt-1">{promo.title}</p>
                        <p className="text-xs text-slate-400">{promo.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default RiderDashboard;
