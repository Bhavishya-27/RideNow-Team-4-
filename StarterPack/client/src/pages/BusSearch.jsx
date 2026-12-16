import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bus, Clock, MapPin, Armchair } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import busService from '../services/busService';
import busBookingService from '../services/busBookingService';
import promotionService from '../services/promotionService';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const BusSearch = () => {
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // Seat selection modal state
  const [activeSchedule, setActiveSchedule] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengerNames, setPassengerNames] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoMessage, setPromoMessage] = useState('');
  const [modalError, setModalError] = useState('');
  const [booking, setBooking] = useState(false);

  const fetchSchedules = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await busService.getSchedules({
        page,
        limit: 8,
        origin: origin || undefined,
        destination: destination || undefined,
        date: date || undefined
      });
      setSchedules(res.data?.items || []);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bus schedules');
    } finally {
      setLoading(false);
    }
  }, [page, origin, destination, date]);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchSchedules();
  };

  const openSeatModal = async (schedule) => {
    try {
      const res = await busService.getScheduleById(schedule._id);
      setActiveSchedule(res.data);
      setSelectedSeats([]);
      setPassengerNames('');
      setPromoCode('');
      setPromoDiscount(0);
      setPromoMessage('');
      setModalError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load seat layout');
    }
  };

  const toggleSeat = (seatLabel) => {
    setPromoDiscount(0);
    setPromoMessage('');
    setSelectedSeats((prev) =>
      prev.includes(seatLabel) ? prev.filter((s) => s !== seatLabel) : [...prev, seatLabel]
    );
  };

  const handleValidatePromo = async () => {
    if (!promoCode.trim() || !activeSchedule || selectedSeats.length === 0) return;
    try {
      const total = selectedSeats.length * activeSchedule.farePerSeat;
      const res = await promotionService.validatePromotion({
        code: promoCode.trim(),
        orderAmount: total,
        targetType: 'bus'
      });
      setPromoDiscount(res.data.discountAmount);
      setPromoMessage(`Promo applied! Saving ${formatCurrency(res.data.discountAmount)}`);
    } catch (err) {
      setPromoDiscount(0);
      setPromoMessage(err.response?.data?.message || 'Invalid promo code');
    }
  };

  const handleBookSeats = async () => {
    if (!activeSchedule || selectedSeats.length === 0) return;
    setModalError('');
    try {
      setBooking(true);
      await busBookingService.createBooking({
        scheduleId: activeSchedule._id,
        seats: selectedSeats,
        passengerNames: passengerNames
          .split(',')
          .map((n) => n.trim())
          .filter(Boolean),
        promoCode: promoCode.trim() || undefined
      });
      setActiveSchedule(null);
      navigate('/bus-tickets');
    } catch (err) {
      setModalError(err.response?.data?.message || 'Seat booking failed');
    } finally {
      setBooking(false);
    }
  };

  const totalSeats = activeSchedule?.bus?.totalSeats || 36;
  const bookedSet = new Set(activeSchedule?.bookedSeats || []);
  const subtotal = activeSchedule ? selectedSeats.length * activeSchedule.farePerSeat : 0;
  const finalAmount = Math.max(0, subtotal - promoDiscount);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Search & Reserve Bus Tickets
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse scheduled routes, inspect live seat availability, and book your seats.
          </p>
        </div>

        <Card>
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <Input
              label="From (Origin)"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Bengaluru"
            />
            <Input
              label="To (Destination)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. Mysuru"
            />
            <Input
              label="Travel Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">Search</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOrigin('');
                  setDestination('');
                  setDate('');
                  setPage(1);
                }}
              >
                Reset
              </Button>
            </div>
          </form>
        </Card>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <Loader />
          </div>
        ) : schedules.length === 0 ? (
          <EmptyState
            icon={Bus}
            title="No buses found"
            description="No scheduled buses matched your search criteria. Try clearing filters."
          />
        ) : (
          <div className="space-y-4">
            {schedules.map((sched) => {
              const capacity = sched.bus?.totalSeats || 40;
              const available = capacity - (sched.bookedSeats?.length || 0);
              return (
                <Card key={sched._id} className="border border-slate-800">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-100">{sched.bus?.busName}</h3>
                        <Badge variant="primary">{sched.bus?.busType}</Badge>
                        <span className="text-xs text-slate-400 font-mono">{sched.bus?.busNumber}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <MapPin size={15} className="text-indigo-400" />
                          {sched.route?.origin} → {sched.route?.destination}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-slate-400">
                          <Clock size={14} />
                          Departs: {formatDateTime(sched.departureTime)} ({sched.route?.estimatedDuration})
                        </span>
                      </div>

                      {sched.bus?.amenities?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {sched.bus.amenities.map((a) => (
                            <span
                              key={a}
                              className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex sm:flex-row md:flex-col items-start md:items-end justify-between gap-2">
                      <div className="md:text-right">
                        <p className="text-2xl font-extrabold text-slate-100">
                          {formatCurrency(sched.farePerSeat)}
                        </p>
                        <p className="text-xs text-emerald-400 font-medium">
                          {available} of {capacity} seats left
                        </p>
                      </div>
                      <Button
                        onClick={() => openSeatModal(sched)}
                        disabled={available === 0 || !['scheduled', 'boarding'].includes(sched.status)}
                      >
                        <Armchair size={15} className="mr-1.5" /> Select Seats
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
            <Pagination currentPage={page} totalPages={pages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Visual Seat Picker Modal */}
      <Modal
        isOpen={Boolean(activeSchedule)}
        onClose={() => setActiveSchedule(null)}
        title={`Select Seats — ${activeSchedule?.bus?.busName || ''}`}
        size="lg"
      >
        {activeSchedule && (
          <div className="space-y-5">
            {modalError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
                {modalError}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
              <span>
                {activeSchedule.route?.origin} → {activeSchedule.route?.destination}
              </span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-slate-700 inline-block" /> Available
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-indigo-600 inline-block" /> Selected
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-red-500/40 inline-block" /> Booked
                </span>
              </div>
            </div>

            {/* 4-column bus seat grid */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-60 overflow-y-auto p-2 bg-slate-950/50 rounded-xl border border-slate-800">
              {Array.from({ length: totalSeats }, (_, i) => {
                const label = `S${i + 1}`;
                const isBooked = bookedSet.has(label);
                const isSelected = selectedSeats.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    disabled={isBooked}
                    onClick={() => toggleSeat(label)}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-all border ${
                      isBooked
                        ? 'bg-red-500/15 border-red-500/30 text-red-400 cursor-not-allowed opacity-60'
                        : isSelected
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-md shadow-indigo-600/30'
                        : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-indigo-500'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Passenger Names (comma separated)"
                value={passengerNames}
                onChange={(e) => setPassengerNames(e.target.value)}
                placeholder="e.g. Riya Sharma, Meera Sharma"
              />
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Promo Code (Optional)
                </label>
                <div className="flex gap-2">
                  <Input
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="e.g. BUS100"
                  />
                  <Button type="button" variant="outline" onClick={handleValidatePromo}>
                    Apply
                  </Button>
                </div>
                {promoMessage && (
                  <p className="text-xs text-indigo-300 mt-1">{promoMessage}</p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <div>
                <p className="text-xs text-slate-400">
                  Selected Seats:{' '}
                  <strong className="text-slate-200">
                    {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}
                  </strong>
                </p>
                <p className="text-lg font-extrabold text-slate-100">
                  Total: {formatCurrency(finalAmount)}
                  {promoDiscount > 0 && (
                    <span className="text-xs text-emerald-400 font-normal ml-2">
                      (Saved {formatCurrency(promoDiscount)})
                    </span>
                  )}
                </p>
              </div>
              <Button
                onClick={handleBookSeats}
                disabled={selectedSeats.length === 0 || booking}
              >
                {booking ? 'Reserving...' : 'Confirm Ticket Reservation'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default BusSearch;
