import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bike, Car, Navigation, Sparkles, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import fareRuleService from '../services/fareRuleService';
import rideService from '../services/rideService';
import { formatCurrency } from '../utils/formatters';

const VEHICLE_CATEGORIES = [
  { id: 'bike', name: 'Bike', subtitle: 'Quick solo commute', icon: Bike },
  { id: 'auto', name: 'Auto', subtitle: 'Affordable city travel', icon: Navigation },
  { id: 'cab', name: 'Cab', subtitle: 'Comfortable AC sedan', icon: Car }
];

const QUICK_ROUTES = [
  { label: 'Indiranagar → MG Road (5.5 km)', pickup: 'Indiranagar 100ft Road', destination: 'MG Road Metro', distanceKm: 5.5 },
  { label: 'Koramangala → Whitefield (14 km)', pickup: 'Koramangala 4th Block', destination: 'Whitefield ITPL', distanceKm: 14 },
  { label: 'Majestic → Electronic City (19 km)', pickup: 'Majestic Bus Stand', destination: 'Electronic City Phase 1', distanceKm: 19 }
];

const BookRide = () => {
  const navigate = useNavigate();
  const [fareRules, setFareRules] = useState([]);
  const [loadingRules, setLoadingRules] = useState(true);

  const [vehicleType, setVehicleType] = useState('cab');
  const [pickupAddress, setPickupAddress] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [distanceKm, setDistanceKm] = useState('8');
  const [promoCode, setPromoCode] = useState('');

  const [estimate, setEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadRules = async () => {
      try {
        const res = await fareRuleService.getFareRules();
        setFareRules(res.data || []);
      } catch {
        // Fallback estimates still work via backend defaults
      } finally {
        setLoadingRules(false);
      }
    };
    loadRules();
  }, []);

  const applyPreset = (preset) => {
    setPickupAddress(preset.pickup);
    setDestinationAddress(preset.destination);
    setDistanceKm(String(preset.distanceKm));
    setEstimate(null);
    setError('');
  };

  const handleEstimate = async (e) => {
    e.preventDefault();
    setError('');
    if (!pickupAddress.trim() || !destinationAddress.trim() || !distanceKm) {
      setError('Please enter pickup, destination, and estimated distance.');
      return;
    }

    try {
      setEstimating(true);
      const res = await rideService.estimateFare({
        vehicleType,
        distanceKm: Number(distanceKm),
        promoCode: promoCode.trim() || undefined
      });
      setEstimate(res.data);
    } catch (err) {
      setEstimate(null);
      setError(err.response?.data?.message || 'Failed to estimate fare');
    } finally {
      setEstimating(false);
    }
  };

  const handleBookRide = async () => {
    setError('');
    try {
      setBooking(true);
      await rideService.createRide({
        vehicleType,
        pickup: { address: pickupAddress.trim() },
        destination: { address: destinationAddress.trim() },
        distanceKm: Number(distanceKm),
        promoCode: promoCode.trim() || undefined
      });
      navigate('/rides');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not book ride');
    } finally {
      setBooking(false);
    }
  };

  const getRuleForType = (type) => fareRules.find((r) => r.vehicleType === type);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Book a Local Ride</h1>
          <p className="text-sm text-slate-400 mt-1">
            Choose a bike, auto, or cab, preview smart fare pricing, and match with nearby drivers.
          </p>
        </div>

        {/* Quick presets for easy testing */}
        <div className="flex flex-wrap gap-2">
          {QUICK_ROUTES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="text-xs px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 hover:border-indigo-500 hover:text-indigo-300 transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card title="Trip & Vehicle Details">
              <form onSubmit={handleEstimate} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Select Vehicle Category
                  </label>
                  {loadingRules ? (
                    <Loader size="sm" />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {VEHICLE_CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const rule = getRuleForType(cat.id);
                        const selected = vehicleType === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              setVehicleType(cat.id);
                              setEstimate(null);
                            }}
                            className={`p-4 rounded-xl border text-left transition-all ${
                              selected
                                ? 'bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500'
                                : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <Icon
                                size={22}
                                className={selected ? 'text-indigo-400' : 'text-slate-400'}
                              />
                              {rule && (
                                <span className="text-xs font-bold text-slate-300">
                                  {formatCurrency(rule.perKmRate)}/km
                                </span>
                              )}
                            </div>
                            <p className="font-bold text-slate-100 text-sm">{cat.name}</p>
                            <p className="text-xs text-slate-400 mt-0.5">{cat.subtitle}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <Input
                  label="Pickup Location"
                  value={pickupAddress}
                  onChange={(e) => {
                    setPickupAddress(e.target.value);
                    setEstimate(null);
                  }}
                  placeholder="e.g. Indiranagar Metro Station"
                  required
                />

                <Input
                  label="Destination Location"
                  value={destinationAddress}
                  onChange={(e) => {
                    setDestinationAddress(e.target.value);
                    setEstimate(null);
                  }}
                  placeholder="e.g. Electronic City Phase 1"
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Distance (km)"
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={distanceKm}
                    onChange={(e) => {
                      setDistanceKm(e.target.value);
                      setEstimate(null);
                    }}
                    required
                  />
                  <Input
                    label="Promo Code (Optional)"
                    value={promoCode}
                    onChange={(e) => {
                      setPromoCode(e.target.value.toUpperCase());
                      setEstimate(null);
                    }}
                    placeholder="e.g. RIDE20 or FIRST50"
                  />
                </div>

                <Button type="submit" variant="secondary" className="w-full" disabled={estimating}>
                  {estimating ? 'Calculating...' : 'Calculate Fare Estimate'}
                </Button>
              </form>
            </Card>
          </div>

          {/* Fare Summary Panel */}
          <div>
            <Card title="Fare Breakdown" subtitle="Transparent smart pricing">
              {!estimate ? (
                <div className="text-center py-8 space-y-2">
                  <Sparkles className="mx-auto text-indigo-400" size={28} />
                  <p className="text-sm text-slate-400">
                    Fill your route details and click <strong>Calculate Fare Estimate</strong> to preview pricing and driver availability.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Category</span>
                    <Badge variant="primary" className="uppercase">{estimate.vehicleType}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Distance / Est. Time</span>
                    <span className="text-slate-200 font-medium">
                      {estimate.distanceKm} km • ~{estimate.estimatedDurationMin} min
                    </span>
                  </div>
                  <div className="border-t border-slate-800 pt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Base Fare</span>
                      <span className="text-slate-200">{formatCurrency(estimate.baseFare)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Distance Fare</span>
                      <span className="text-slate-200">{formatCurrency(estimate.distanceFare)}</span>
                    </div>
                    {estimate.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Promo ({estimate.appliedPromo})</span>
                        <span>-{formatCurrency(estimate.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold text-slate-100 border-t border-slate-800 pt-2">
                      <span>Total Estimated Fare</span>
                      <span>{formatCurrency(estimate.fare)}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                    <CheckCircle2
                      size={16}
                      className={estimate.availableDriversCount > 0 ? 'text-emerald-400' : 'text-amber-400'}
                    />
                    <span>
                      {estimate.availableDriversCount > 0
                        ? `${estimate.availableDriversCount} online ${estimate.vehicleType} driver(s) ready for auto-matching`
                        : 'No drivers online right now — request will enter the live driver queue'}
                    </span>
                  </div>

                  <Button
                    onClick={handleBookRide}
                    className="w-full py-2.5"
                    disabled={booking}
                  >
                    {booking ? 'Booking Ride...' : `Confirm & Book (${formatCurrency(estimate.fare)})`}
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default BookRide;
