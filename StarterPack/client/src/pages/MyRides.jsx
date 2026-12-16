import React, { useEffect, useState, useCallback } from 'react';
import { MessageSquare, CreditCard, Star, Send, RefreshCw, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import rideService from '../services/rideService';
import messageService from '../services/messageService';
import paymentService from '../services/paymentService';
import { formatCurrency, formatDateTime, getStatusBadgeVariant } from '../utils/formatters';

const STATUS_OPTIONS = [
  { value: 'requested', label: 'Requested' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'arrived', label: 'Arrived' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' }
];

const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI (Mock Instant Pay)' },
  { value: 'card', label: 'Credit / Debit Card' },
  { value: 'wallet', label: 'RideNow Wallet' },
  { value: 'cash', label: 'Cash Paid to Driver' }
];

const MyRides = () => {
  const { user } = useAuth();
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // Selected ride modal (tracking + chat)
  const [selectedRide, setSelectedRide] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    if (!selectedRide) return undefined;
    const interval = setInterval(async () => {
      try {
        const [rideRes, msgRes] = await Promise.all([
          rideService.getRideById(selectedRide._id),
          messageService.getRideMessages(selectedRide._id)
        ]);
        setSelectedRide(rideRes.data);
        setMessages(msgRes.data || []);
      } catch {
        // Ignore transient poll errors
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [selectedRide?._id]);

  // Payment modal
  const [payRide, setPayRide] = useState(null);
  const [payMethod, setPayMethod] = useState('upi');
  const [paying, setPaying] = useState(false);

  // Rating modal
  const [rateRideObj, setRateRideObj] = useState(null);
  const [ratingVal, setRatingVal] = useState('5');
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingRate, setSubmittingRate] = useState(false);

  // Cancel confirmation
  const [cancelTarget, setCancelTarget] = useState(null);

  const fetchRides = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await rideService.getRides({
        page,
        limit: 8,
        search: search || undefined,
        status: statusFilter || undefined
      });
      setRides(res.data?.items || []);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch rides');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchRides();
  }, [fetchRides]);

  const openRideDetails = async (ride) => {
    setSelectedRide(ride);
    setModalError('');
    try {
      const [rideRes, msgRes] = await Promise.all([
        rideService.getRideById(ride._id),
        messageService.getRideMessages(ride._id)
      ]);
      setSelectedRide(rideRes.data);
      setMessages(msgRes.data || []);
    } catch (err) {
      setModalError(err.response?.data?.message || 'Could not load ride details');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || !selectedRide) return;
    try {
      setSendingMsg(true);
      const res = await messageService.sendRideMessage(selectedRide._id, chatText.trim());
      setMessages((prev) => [...prev, res.data]);
      setChatText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleDriverProgress = async (rideId, nextStatus) => {
    try {
      const res = await rideService.updateStatus(rideId, nextStatus);
      setSelectedRide(res.data);
      fetchRides();
    } catch (err) {
      setError(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    try {
      await rideService.updateStatus(cancelTarget._id, 'cancelled', 'Cancelled via dashboard');
      setCancelTarget(null);
      if (selectedRide?._id === cancelTarget._id) setSelectedRide(null);
      fetchRides();
    } catch (err) {
      setError(err.response?.data?.message || 'Cancellation failed');
      setCancelTarget(null);
    }
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!payRide) return;
    setModalError('');
    try {
      setPaying(true);
      await paymentService.createPayment({
        bookingType: 'ride',
        bookingId: payRide._id,
        method: payMethod
      });
      setPayRide(null);
      fetchRides();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleRatingSubmit = async (e) => {
    e.preventDefault();
    if (!rateRideObj) return;
    try {
      setSubmittingRate(true);
      await rideService.rateRide(rateRideObj._id, Number(ratingVal), feedbackText);
      setRateRideObj(null);
      setFeedbackText('');
      fetchRides();
    } catch (err) {
      setError(err.response?.data?.message || 'Rating failed');
    } finally {
      setSubmittingRate(false);
    }
  };

  const nextDriverAction = (status) => {
    if (status === 'accepted') return { label: 'Mark Arrived', next: 'arrived' };
    if (status === 'arrived') return { label: 'Start Trip', next: 'in_progress' };
    if (status === 'in_progress') return { label: 'Complete Ride', next: 'completed' };
    return null;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              {user?.role === 'admin' ? 'All Platform Rides' : 'My Rides'}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Track ride statuses, communicate in-ride, and manage payments.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchRides} className="flex items-center gap-1.5 self-start">
            <RefreshCw size={14} /> Refresh
          </Button>
        </div>

        <Card>
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <SearchBar
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search pickup or destination..."
              className="flex-1"
            />
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={STATUS_OPTIONS}
              placeholder="All Statuses"
              className="sm:w-52"
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12">
              <Loader />
            </div>
          ) : rides.length === 0 ? (
            <EmptyState
              title="No rides found"
              description="No matching rides were found for your current filters."
            />
          ) : (
            <>
              <Table
                headers={['Route', 'Vehicle', 'Fare', 'Status', 'Payment', 'Date', 'Actions']}
                data={rides}
                renderRow={(ride) => {
                  const driverAct = user?.role === 'driver' ? nextDriverAction(ride.status) : null;
                  return (
                    <tr key={ride._id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 text-sm text-slate-200">
                        <div className="font-semibold">{ride.pickup?.address}</div>
                        <div className="text-xs text-slate-400">→ {ride.destination?.address}</div>
                        {user?.role !== 'user' && ride.rider && (
                          <div className="text-xs text-indigo-400 mt-0.5">Rider: {ride.rider.name}</div>
                        )}
                        {user?.role !== 'driver' && ride.driver && (
                          <div className="text-xs text-emerald-400 mt-0.5">Driver: {ride.driver.name}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-300 uppercase font-medium">
                        {ride.vehicleType}
                        <div className="text-xs text-slate-500 normal-case">{ride.distanceKm} km</div>
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-100">
                        {formatCurrency(ride.fare)}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusBadgeVariant(ride.status)}>
                          {ride.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusBadgeVariant(ride.paymentStatus)}>
                          {ride.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                        {formatDateTime(ride.createdAt)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={() => openRideDetails(ride)}>
                            <MessageSquare size={13} className="mr-1" /> Track / Chat
                          </Button>
                          {driverAct && (
                            <Button
                              size="sm"
                              variant="success"
                              onClick={() => handleDriverProgress(ride._id, driverAct.next)}
                            >
                              {driverAct.label}
                            </Button>
                          )}
                          {user?.role === 'user' &&
                            ride.status === 'completed' &&
                            ride.paymentStatus === 'unpaid' && (
                              <Button size="sm" onClick={() => setPayRide(ride)}>
                                <CreditCard size={13} className="mr-1" /> Pay
                              </Button>
                            )}
                          {user?.role === 'user' && ride.status === 'completed' && !ride.rating && (
                            <Button size="sm" variant="secondary" onClick={() => setRateRideObj(ride)}>
                              <Star size={13} className="mr-1" /> Rate
                            </Button>
                          )}
                          {['requested', 'accepted', 'arrived'].includes(ride.status) &&
                            (user?.role === 'user' || user?.role === 'admin') && (
                              <Button size="sm" variant="danger" onClick={() => setCancelTarget(ride)}>
                                <XCircle size={13} className="mr-1" /> Cancel
                              </Button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                }}
              />
              <Pagination currentPage={page} totalPages={pages} onPageChange={setPage} className="mt-4" />
            </>
          )}
        </Card>
      </div>

      {/* Ride Tracking & Chat Modal */}
      <Modal
        isOpen={Boolean(selectedRide)}
        onClose={() => setSelectedRide(null)}
        title="Ride Status & Live Communication"
        size="lg"
      >
        {selectedRide && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-900/70 border border-slate-800">
              <div>
                <p className="text-xs text-slate-400 uppercase font-bold">Pickup → Destination</p>
                <p className="text-sm font-semibold text-slate-100 mt-1">
                  {selectedRide.pickup?.address} → {selectedRide.destination?.address}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Distance: {selectedRide.distanceKm} km • Fare: {formatCurrency(selectedRide.fare)}
                </p>
              </div>
              <div className="space-y-1 sm:text-right">
                <Badge variant={getStatusBadgeVariant(selectedRide.status)}>
                  {selectedRide.status.replace('_', ' ')}
                </Badge>
                {user?.role === 'user' && selectedRide.otp && selectedRide.status !== 'completed' && (
                  <p className="text-xs text-indigo-300 font-semibold mt-1">
                    Pickup OTP: <span className="font-mono text-sm">{selectedRide.otp}</span>
                  </p>
                )}
                {selectedRide.driver && (
                  <p className="text-xs text-slate-300">
                    Driver: {selectedRide.driver.name}{' '}
                    {selectedRide.driverProfile
                      ? `(${selectedRide.driverProfile.vehicleModel} • ${selectedRide.driverProfile.vehicleNumber})`
                      : ''}
                  </p>
                )}
              </div>
            </div>

            {user?.role === 'driver' && nextDriverAction(selectedRide.status) && (
              <div className="flex justify-end">
                <Button
                  variant="success"
                  onClick={() =>
                    handleDriverProgress(selectedRide._id, nextDriverAction(selectedRide.status).next)
                  }
                >
                  {nextDriverAction(selectedRide.status).label}
                </Button>
              </div>
            )}

            {/* In-Ride Messages */}
            <div className="border border-slate-800 rounded-xl p-4 bg-slate-900/40 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Rider–Driver Chat
              </h4>
              <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-500">No messages yet. Say hello!</p>
                ) : (
                  messages.map((m) => {
                    const isMe = m.sender?._id === user?._id;
                    return (
                      <div
                        key={m._id}
                        className={`p-2.5 rounded-lg text-sm max-w-[80%] ${
                          isMe
                            ? 'ml-auto bg-indigo-600/25 border border-indigo-500/30 text-slate-100'
                            : 'bg-slate-800/80 text-slate-200'
                        }`}
                      >
                        <p className="text-[11px] font-semibold text-indigo-300 mb-0.5">
                          {m.sender?.name} ({m.sender?.role})
                        </p>
                        <p>{m.text}</p>
                      </div>
                    );
                  })
                )}
              </div>

              {user?.role !== 'admin' && (
                <form onSubmit={handleSendMessage} className="flex gap-2 pt-2">
                  <Input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1"
                  />
                  <Button type="submit" size="sm" disabled={sendingMsg}>
                    <Send size={14} />
                  </Button>
                </form>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Mock Payment Modal */}
      <Modal isOpen={Boolean(payRide)} onClose={() => { setPayRide(null); setModalError(''); }} title="Complete Ride Payment">
        {payRide && (
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            {modalError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
                {modalError}
              </div>
            )}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between items-center">
              <div>
                <p className="text-xs text-slate-400">Amount Due</p>
                <p className="text-2xl font-extrabold text-slate-100">{formatCurrency(payRide.fare)}</p>
              </div>
              <Badge variant="info">{payRide.vehicleType}</Badge>
            </div>
            <Select
              label="Payment Method"
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              options={PAYMENT_METHODS}
              required
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setPayRide(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="success" disabled={paying}>
                {paying ? 'Processing...' : `Pay ${formatCurrency(payRide.fare)}`}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Rate Ride Modal */}
      <Modal isOpen={Boolean(rateRideObj)} onClose={() => setRateRideObj(null)} title="Rate Your Ride">
        {rateRideObj && (
          <form onSubmit={handleRatingSubmit} className="space-y-4">
            <Select
              label="Rating (1 to 5 Stars)"
              value={ratingVal}
              onChange={(e) => setRatingVal(e.target.value)}
              options={[
                { value: '5', label: '5 - Excellent' },
                { value: '4', label: '4 - Good' },
                { value: '3', label: '3 - Average' },
                { value: '2', label: '2 - Poor' },
                { value: '1', label: '1 - Bad' }
              ]}
              required
            />
            <Textarea
              label="Feedback (Optional)"
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Share your trip experience..."
              rows={3}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRateRideObj(null)}>
                Close
              </Button>
              <Button type="submit" disabled={submittingRate}>
                {submittingRate ? 'Submitting...' : 'Submit Rating'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Cancel Ride Confirm */}
      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel this ride?"
        message="Are you sure you want to cancel this ride booking?"
        confirmText="Yes, Cancel Ride"
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
};

export default MyRides;
