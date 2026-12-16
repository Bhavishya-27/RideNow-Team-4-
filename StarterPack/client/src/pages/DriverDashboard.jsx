import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Power, IndianRupee, Star, CheckCircle, XCircle, FileCheck, RefreshCw } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import driverService from '../services/driverService';
import rideService from '../services/rideService';
import { formatCurrency, formatDateTime, getStatusBadgeVariant } from '../utils/formatters';

const DriverDashboard = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [availableRides, setAvailableRides] = useState([]);
  const [activeRides, setActiveRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState('');

  const loadDriverData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [profRes, availRes, myRidesRes] = await Promise.all([
        driverService.getMyProfile(),
        rideService.getAvailableRides({ limit: 10 }),
        rideService.getRides({ limit: 5 })
      ]);
      setProfile(profRes.data);
      setAvailableRides(availRes.data?.items || []);
      setActiveRides(
        (myRidesRes.data?.items || []).filter((r) =>
          ['accepted', 'arrived', 'in_progress'].includes(r.status)
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load driver dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDriverData();
  }, [loadDriverData]);

  const handleToggleAvailability = async () => {
    if (!profile) return;
    try {
      setToggling(true);
      const res = await driverService.toggleAvailability(!profile.isAvailable);
      setProfile((prev) => ({ ...prev, isAvailable: res.data.isAvailable }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update availability');
    } finally {
      setToggling(false);
    }
  };

  const handleAccept = async (rideId) => {
    try {
      await rideService.acceptRide(rideId);
      loadDriverData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to accept ride');
    }
  };

  const handleReject = async (rideId) => {
    try {
      await rideService.rejectRide(rideId);
      loadDriverData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to decline ride');
    }
  };

  const handleProgress = async (rideId, nextStatus) => {
    try {
      await rideService.updateStatus(rideId, nextStatus);
      loadDriverData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ride status');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Driver Hub</h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage your availability, accept ride requests, and track earnings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" onClick={loadDriverData}>
              <RefreshCw size={14} className="mr-1.5" /> Refresh
            </Button>
            {profile?.approvalStatus === 'approved' && (
              <Button
                variant={profile.isAvailable ? 'danger' : 'success'}
                onClick={handleToggleAvailability}
                disabled={toggling}
                className="flex items-center gap-2"
              >
                <Power size={16} />
                <span>{profile.isAvailable ? 'Go Offline' : 'Go Online'}</span>
              </Button>
            )}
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
        ) : !profile ? (
          <EmptyState
            icon={FileCheck}
            title="Complete Driver Onboarding"
            description="Submit your driving licence and vehicle details for admin verification before accepting rides."
            actionText="Submit Licence & Vehicle Details"
            onAction={() => navigate('/driver/profile')}
          />
        ) : (
          <>
            {profile.approvalStatus !== 'approved' && (
              <div
                className={`p-4 rounded-xl border text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  profile.approvalStatus === 'pending'
                    ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                    : 'bg-red-500/10 border-red-500/20 text-red-300'
                }`}
              >
                <div>
                  <strong>Approval Status: {profile.approvalStatus.toUpperCase()}</strong>
                  <p className="text-xs opacity-90 mt-0.5">
                    {profile.approvalStatus === 'pending'
                      ? 'Your documents are under administrator review.'
                      : `Rejected: ${profile.rejectionReason || 'Please update your details.'}`}
                  </p>
                </div>
                <Link to="/driver/profile">
                  <Button size="sm" variant="outline">
                    Update Profile
                  </Button>
                </Link>
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <p className="text-xs uppercase font-bold text-slate-400">Status</p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant={profile.isAvailable ? 'success' : 'secondary'}>
                    {profile.isAvailable ? 'Online' : 'Offline'}
                  </Badge>
                  <Badge variant={getStatusBadgeVariant(profile.approvalStatus)}>
                    {profile.approvalStatus}
                  </Badge>
                </div>
              </Card>

              <Card>
                <p className="text-xs uppercase font-bold text-slate-400">Total Earnings</p>
                <p className="text-2xl font-extrabold text-slate-100 mt-1 flex items-center gap-1">
                  <IndianRupee size={18} className="text-emerald-400" />
                  {Number(profile.totalEarnings || 0).toLocaleString('en-IN')}
                </p>
              </Card>

              <Card>
                <p className="text-xs uppercase font-bold text-slate-400">Completed Trips</p>
                <p className="text-2xl font-extrabold text-slate-100 mt-1">
                  {profile.completedTrips || 0}
                </p>
              </Card>

              <Card>
                <p className="text-xs uppercase font-bold text-slate-400">Rating & Vehicle</p>
                <p className="text-lg font-bold text-slate-100 mt-1 flex items-center gap-1.5">
                  <Star size={16} className="text-amber-400" /> {Number(profile.rating || 5).toFixed(1)}
                  <span className="text-xs font-normal text-slate-400">
                    ({profile.vehicleType?.toUpperCase()} • {profile.vehicleNumber})
                  </span>
                </p>
              </Card>
            </div>

            {/* Active Assigned Rides */}
            {activeRides.length > 0 && (
              <Card title="Active Assigned Rides" subtitle="Update trip milestones as you progress.">
                <div className="space-y-3">
                  {activeRides.map((ride) => (
                    <div
                      key={ride._id}
                      className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant={getStatusBadgeVariant(ride.status)}>
                            {ride.status.replace('_', ' ')}
                          </Badge>
                          <span className="text-xs text-slate-300 font-semibold">
                            Rider: {ride.rider?.name} ({ride.rider?.phone || 'N/A'})
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-100 mt-2">
                          {ride.pickup?.address} → {ride.destination?.address}
                        </p>
                        <p className="text-xs text-slate-400">
                          {ride.distanceKm} km • Fare: {formatCurrency(ride.fare)} • OTP: {ride.otp}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {ride.status === 'accepted' && (
                          <>
                            <Button size="sm" variant="success" onClick={() => handleProgress(ride._id, 'arrived')}>
                              Mark Arrived
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => handleReject(ride._id)}>
                              Decline
                            </Button>
                          </>
                        )}
                        {ride.status === 'arrived' && (
                          <Button size="sm" variant="success" onClick={() => handleProgress(ride._id, 'in_progress')}>
                            Start Trip
                          </Button>
                        )}
                        {ride.status === 'in_progress' && (
                          <Button size="sm" variant="success" onClick={() => handleProgress(ride._id, 'completed')}>
                            Complete Ride
                          </Button>
                        )}
                        <Link to="/rides">
                          <Button size="sm" variant="outline">
                            Open Chat
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Open Ride Queue */}
            <Card
              title="Available Ride Requests"
              subtitle={`Open requests matching your ${profile.vehicleType} category`}
            >
              {availableRides.length === 0 ? (
                <EmptyState
                  title="No pending requests"
                  description="New local ride requests matching your vehicle category will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {availableRides.map((ride) => (
                    <div
                      key={ride._id}
                      className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-100">
                          {ride.pickup?.address} → {ride.destination?.address}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Rider: {ride.rider?.name} • {ride.distanceKm} km • {formatDateTime(ride.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-extrabold text-slate-100">
                          {formatCurrency(ride.fare)}
                        </span>
                        <Button size="sm" variant="success" onClick={() => handleAccept(ride._id)}>
                          <CheckCircle size={14} className="mr-1" /> Accept
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleReject(ride._id)}>
                          <XCircle size={14} className="mr-1" /> Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DriverDashboard;
