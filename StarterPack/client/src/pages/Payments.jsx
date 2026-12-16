import React, { useEffect, useState, useCallback } from 'react';
import { Receipt, Download, CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import paymentService from '../services/paymentService';
import { formatCurrency, formatDateTime, getStatusBadgeVariant } from '../utils/formatters';

const Payments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [bookingType, setBookingType] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [invoice, setInvoice] = useState(null);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await paymentService.getPayments({
        page,
        limit: 8,
        search: search || undefined,
        bookingType: bookingType || undefined
      });
      setPayments(res.data?.items || []);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [page, search, bookingType]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const openInvoice = async (paymentId) => {
    try {
      const res = await paymentService.getInvoice(paymentId);
      setInvoice(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load invoice');
    }
  };

  const handleDownloadInvoice = () => {
    if (!invoice) return;
    const lines = [
      '========================================',
      '           RIDENOW TAX INVOICE          ',
      '========================================',
      `Invoice Number : ${invoice.invoiceNumber}`,
      `Transaction ID : ${invoice.transactionId}`,
      `Paid At        : ${formatDateTime(invoice.paidAt)}`,
      `Customer       : ${invoice.user?.name} (${invoice.user?.email})`,
      `Booking Type   : ${invoice.bookingType.toUpperCase()}`,
      `Payment Method : ${invoice.method.toUpperCase()}`,
      '----------------------------------------',
      invoice.bookingType === 'ride' && invoice.ride
        ? `Route          : ${invoice.ride.pickup?.address} -> ${invoice.ride.destination?.address}\nVehicle        : ${invoice.ride.vehicleType.toUpperCase()} (${invoice.ride.distanceKm} km)`
        : invoice.busBooking
        ? `Bus Booking    : ${invoice.busBooking.bookingCode}\nRoute          : ${invoice.busBooking.schedule?.route?.origin} -> ${invoice.busBooking.schedule?.route?.destination}\nSeats          : ${invoice.busBooking.seats?.join(', ')}`
        : 'Details        : RideNow Booking',
      '----------------------------------------',
      `TOTAL PAID     : ${formatCurrency(invoice.amount)}`,
      'Status         : PAID',
      '========================================'
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${invoice.invoiceNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            {user?.role === 'admin' ? 'Platform Payments & Invoices' : 'My Payments & Invoices'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review completed transactions and download ride or bus ticket invoices.
          </p>
        </div>

        <Card>
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <SearchBar
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search transaction ID or invoice number..."
              className="flex-1"
            />
            <Select
              value={bookingType}
              onChange={(e) => {
                setBookingType(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'ride', label: 'Local Rides' },
                { value: 'bus', label: 'Bus Tickets' }
              ]}
              placeholder="All Types"
              className="sm:w-48"
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12"><Loader /></div>
          ) : payments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No payment records"
              description="Completed payments for rides and bus tickets will appear here."
            />
          ) : (
            <>
              <Table
                headers={['Invoice / TXN', 'Customer', 'Type', 'Method', 'Amount', 'Status', 'Date', 'Action']}
                data={payments}
                renderRow={(p) => (
                  <tr key={p._id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-4 text-xs font-mono">
                      <div className="font-bold text-indigo-300">{p.invoiceNumber}</div>
                      <div className="text-slate-400">{p.transactionId}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-200">{p.user?.name}</td>
                    <td className="px-6 py-4"><Badge variant="info">{p.bookingType}</Badge></td>
                    <td className="px-6 py-4 text-xs uppercase text-slate-300 font-semibold">{p.method}</td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-100">{formatCurrency(p.amount)}</td>
                    <td className="px-6 py-4">
                      <Badge variant={getStatusBadgeVariant('paid')}>{p.status}</Badge>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                      {formatDateTime(p.paidAt)}
                    </td>
                    <td className="px-6 py-4">
                      <Button size="sm" variant="outline" onClick={() => openInvoice(p._id)}>
                        <Receipt size={13} className="mr-1" /> Invoice
                      </Button>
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
        isOpen={Boolean(invoice)}
        onClose={() => setInvoice(null)}
        title={`Invoice — ${invoice?.invoiceNumber || ''}`}
      >
        {invoice && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Invoice No.</span>
                <span className="font-mono font-bold text-indigo-300">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Transaction ID</span>
                <span className="font-mono text-slate-200">{invoice.transactionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Customer</span>
                <span className="text-slate-200">{invoice.user?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Paid On</span>
                <span className="text-slate-200">{formatDateTime(invoice.paidAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Method</span>
                <span className="uppercase text-slate-200">{invoice.method}</span>
              </div>
            </div>

            {invoice.bookingType === 'ride' && invoice.ride && (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-1">
                <p className="text-xs uppercase font-bold text-slate-400">Ride Summary</p>
                <p className="text-slate-100 font-semibold">
                  {invoice.ride.pickup?.address} → {invoice.ride.destination?.address}
                </p>
                <p className="text-xs text-slate-400">
                  {invoice.ride.vehicleType.toUpperCase()} • {invoice.ride.distanceKm} km
                </p>
              </div>
            )}

            {invoice.bookingType === 'bus' && invoice.busBooking && (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-1">
                <p className="text-xs uppercase font-bold text-slate-400">Bus Ticket Summary</p>
                <p className="text-slate-100 font-semibold">
                  {invoice.busBooking.schedule?.route?.origin} →{' '}
                  {invoice.busBooking.schedule?.route?.destination}
                </p>
                <p className="text-xs text-slate-400">
                  Code: {invoice.busBooking.bookingCode} • Seats: {invoice.busBooking.seats?.join(', ')}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div>
                <p className="text-xs text-slate-400">Total Paid</p>
                <p className="text-2xl font-extrabold text-emerald-400">
                  {formatCurrency(invoice.amount)}
                </p>
              </div>
              <Button onClick={handleDownloadInvoice} className="flex items-center gap-2">
                <Download size={15} /> Download Invoice
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default Payments;
