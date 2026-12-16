import React, { useEffect, useState } from 'react';
import { Upload, ExternalLink } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import driverService from '../services/driverService';
import { getStatusBadgeVariant } from '../utils/formatters';

const VEHICLE_OPTIONS = [
  { value: 'bike', label: 'Bike (Two-Wheeler)' },
  { value: 'auto', label: 'Auto Rickshaw' },
  { value: 'cab', label: 'Cab (Sedan / Hatchback)' }
];

const DriverOnboarding = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);
  const [file, setFile] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [form, setForm] = useState({
    licenseNumber: '',
    licenseExpiry: '',
    vehicleType: 'cab',
    vehicleModel: '',
    vehicleNumber: '',
    vehicleColor: 'White',
    currentAddress: 'City Center'
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await driverService.getMyProfile();
        if (res.data) {
          setProfile(res.data);
          setForm({
            licenseNumber: res.data.licenseNumber || '',
            licenseExpiry: res.data.licenseExpiry
              ? new Date(res.data.licenseExpiry).toISOString().split('T')[0]
              : '',
            vehicleType: res.data.vehicleType || 'cab',
            vehicleModel: res.data.vehicleModel || '',
            vehicleNumber: res.data.vehicleNumber || '',
            vehicleColor: res.data.vehicleColor || 'White',
            currentAddress: res.data.currentLocation?.address || 'City Center'
          });
        }
      } catch {
        // Ignore if not yet created
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) {
        fd.append('licenseDocument', file);
      }

      const res = await driverService.saveProfile(fd);
      setProfile(res.data);
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save driver profile'
      });
    } finally {
      setSaving(false);
    }
  };

  const apiRoot = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-2xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Driver Licence & Vehicle
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Submit your driving licence and vehicle details for administrator verification.
            </p>
          </div>
          {profile && (
            <Badge variant={getStatusBadgeVariant(profile.approvalStatus)}>
              {profile.approvalStatus}
            </Badge>
          )}
        </div>

        <Card>
          {loading ? (
            <div className="py-12">
              <Loader />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {feedback.text && (
                <div
                  className={`text-xs px-4 py-3 rounded-lg border ${
                    feedback.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Driving Licence Number"
                  name="licenseNumber"
                  value={form.licenseNumber}
                  onChange={handleChange}
                  placeholder="KA01-2022-123456"
                  required
                />
                <Input
                  label="Licence Expiry Date"
                  type="date"
                  name="licenseExpiry"
                  value={form.licenseExpiry}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Vehicle Category"
                  name="vehicleType"
                  value={form.vehicleType}
                  onChange={handleChange}
                  options={VEHICLE_OPTIONS}
                  required
                />
                <Input
                  label="Vehicle Model"
                  name="vehicleModel"
                  value={form.vehicleModel}
                  onChange={handleChange}
                  placeholder="e.g. Hyundai Aura / Bajaj RE"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Vehicle Registration Number"
                  name="vehicleNumber"
                  value={form.vehicleNumber}
                  onChange={handleChange}
                  placeholder="KA01AB4521"
                  required
                />
                <Input
                  label="Vehicle Color"
                  name="vehicleColor"
                  value={form.vehicleColor}
                  onChange={handleChange}
                  placeholder="White"
                />
              </div>

              <Input
                label="Base Operating Area"
                name="currentAddress"
                value={form.currentAddress}
                onChange={handleChange}
                placeholder="e.g. Indiranagar / MG Road"
              />

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Upload Driving Licence (Image or PDF, Optional)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-slate-200 hover:border-indigo-500">
                    <Upload size={15} />
                    <span>{file ? file.name : 'Choose File'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      className="hidden"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {profile?.licenseDocument && (
                    <a
                      href={`${apiRoot}${profile.licenseDocument}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:underline"
                    >
                      View Uploaded Document <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Submitting...' : 'Save & Submit for Verification'}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default DriverOnboarding;
