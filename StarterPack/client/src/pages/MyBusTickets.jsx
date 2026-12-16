import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, CreditCard, XCircle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Select from '../components/Select';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import busBookingService from '../services/busBookingService';
import paymentService from '../services/paymentService';
import { formatCurrency, formatDateTime, getStatusBadgeVariant } from '../utils/formatters';

const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI (Mock Instant Pay)' },
  { value: 'card', label: 'Credit / Debit Card' },
  { value: 'wallet', label: 'RideNow Wallet' }
];

const MyBusTickets = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [payTarget, setPayTarget] = useState(null);
  const [payMethod, setPayMethod] = useState('upi');
  const [paying, setPaying] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await busBookingService.getBookings({ page, limit: 8 });
      setBookings(res.data?.items || []);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bus tickets');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    try {
      setPaying(true);
      await paymentService.createPayment({
        bookingType: 'bus',
        bookingId: payTarget._id,
        method: payMethod
      });
      setPayTarget(null);
      fetchBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    try {
      await busBookingService.cancelBooking(cancelTarget._id);
      setCancelTarget(null);
      fetchBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel ticket');
      setCancelTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">My Bus Tickets</h1>
          <p className="text-sm text-slate-400 mt-1">
            View reserved seats, complete ticket payments, or cancel bookings.
          </p>
        </div>

        <Card>
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12">
              <Loader />
            </div>
          ) : bookings.length === 0 ? (
            <EmptyState
              icon={Ticket}
              title="No bus tickets yet"
              description="Search for upcoming buses and reserve seats."
              actionText="Search Buses"
              onAction={() => navigate('/buses/search')}
            />
          ) : (
            <>
              <Table
                headers={['Booking Code', 'Bus & Route', 'Seats', 'Departure', 'Fare', 'Status', 'Payment', 'Actions']}
                data={bookings}
                renderRow={(b) => (
                  <tr key={b._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 text-xs font-mono font-bold text-indigo-300">
                      {b.bookingCode}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-200">
                      <div className="font-semibold">{b.schedule?.bus?.busName || 'Bus'}</div>
                      <div className="text-xs text-slate-400">
                        {b.schedule?.route?.origin} → {b.schedule?.route?.destination}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-200">
                      {b.seats?.join(', ')}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                      {formatDateTime(b.schedule?.departureTime)}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-100">
                      {formatCurrency(b.finalFare)}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={getStatusBadgeVariant(b.status)}>{b.status}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={getStatusBadgeVariant(b.paymentStatus)}>{b.paymentStatus}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        {b.status === 'confirmed' && b.paymentStatus === 'unpaid' && (
                          <Button size="sm" onClick={() => setPayTarget(b)}>
                            <CreditCard size={13} className="mr-1" /> Pay
                          </Button>
                        )}
                        {b.status === 'confirmed' && (
                          <Button size="sm" variant="danger" onClick={() => setCancelTarget(b)}>
                            <XCircle size={13} className="mr-1" /> Cancel
                          </Button>
                        )}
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

      <Modal isOpen={Boolean(payTarget)} onClose={() => setPayTarget(null)} title="Pay for Bus Ticket">
        {payTarget && (
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between items-center">
              <div>
                <p className="text-xs text-slate-400">Booking {payTarget.bookingCode}</p>
                <p className="text-2xl font-extrabold text-slate-100">
                  {formatCurrency(payTarget.finalFare)}
                </p>
              </div>
              <Badge variant="info">{payTarget.seats?.join(', ')}</Badge>
            </div>
            <Select
              label="Payment Method"
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              options={PAYMENT_METHODS}
              required
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPayTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="success" disabled={paying}>
                {paying ? 'Processing...' : `Pay ${formatCurrency(payTarget.finalFare)}`}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Bus Ticket?"
        message={`This will cancel booking ${cancelTarget?.bookingCode} and release seats ${cancelTarget?.seats?.join(', ')}.`}
        confirmText="Cancel Ticket"
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
};

export default MyBusTickets;
