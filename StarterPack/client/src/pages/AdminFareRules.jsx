import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import fareRuleService from '../services/fareRuleService';

const DEFAULT_CATEGORIES = ['bike', 'auto', 'cab'];

const AdminFareRules = () => {
  const [rules, setRules] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingType, setSavingType] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const loadRules = async () => {
      try {
        const res = await fareRuleService.getFareRules();
        const map = {};
        DEFAULT_CATEGORIES.forEach((cat) => {
          const found = (res.data || []).find((r) => r.vehicleType === cat);
          map[cat] = found || {
            vehicleType: cat,
            baseFare: cat === 'bike' ? 20 : cat === 'auto' ? 30 : 50,
            perKmRate: cat === 'bike' ? 8 : cat === 'auto' ? 12 : 16,
            perMinuteRate: 1,
            minimumFare: cat === 'bike' ? 25 : cat === 'auto' ? 40 : 70,
            surgeMultiplier: 1,
            isActive: true
          };
        });
        setRules(map);
      } catch (err) {
        setMessage({
          type: 'error',
          text: err.response?.data?.message || 'Failed to load fare rules'
        });
      } finally {
        setLoading(false);
      }
    };
    loadRules();
  }, []);

  const handleFieldChange = (type, field, val) => {
    setRules((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        [field]: val
      }
    }));
  };

  const handleSaveRule = async (type) => {
    try {
      setSavingType(type);
      setMessage({ type: '', text: '' });
      const res = await fareRuleService.upsertFareRule(type, rules[type]);
      setRules((prev) => ({ ...prev, [type]: res.data }));
      setMessage({ type: 'success', text: `${type.toUpperCase()} fare rule updated.` });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || `Failed to save ${type} rule`
      });
    } finally {
      setSavingType('');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Smart Fare Rules</h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure base fare, per-km rates, minimum fares, and surge multipliers per vehicle category.
          </p>
        </div>

        {message.text && (
          <div
            className={`text-sm px-4 py-3 rounded-lg border ${
              message.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                : 'bg-red-500/10 border-red-500/20 text-red-400'
            }`}
          >
            {message.text}
          </div>
        )}

        {loading ? (
          <div className="py-12"><Loader /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEFAULT_CATEGORIES.map((type) => {
              const r = rules[type] || {};
              return (
                <Card key={type} title={`${type.toUpperCase()} Pricing`}>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-400">Rule Status</span>
                      <Badge variant={r.isActive ? 'success' : 'secondary'}>
                        {r.isActive ? 'Active' : 'Paused'}
                      </Badge>
                    </div>
                    <Input
                      label="Base Fare (₹)"
                      type="number"
                      min="0"
                      value={r.baseFare ?? ''}
                      onChange={(e) => handleFieldChange(type, 'baseFare', e.target.value)}
                    />
                    <Input
                      label="Per KM Rate (₹)"
                      type="number"
                      min="0"
                      value={r.perKmRate ?? ''}
                      onChange={(e) => handleFieldChange(type, 'perKmRate', e.target.value)}
                    />
                    <Input
                      label="Minimum Fare (₹)"
                      type="number"
                      min="0"
                      value={r.minimumFare ?? ''}
                      onChange={(e) => handleFieldChange(type, 'minimumFare', e.target.value)}
                    />
                    <Input
                      label="Surge Multiplier (1 = normal)"
                      type="number"
                      step="0.1"
                      min="1"
                      value={r.surgeMultiplier ?? 1}
                      onChange={(e) => handleFieldChange(type, 'surgeMultiplier', e.target.value)}
                    />
                    <Button
                      onClick={() => handleSaveRule(type)}
                      disabled={savingType === type}
                      className="w-full flex items-center justify-center gap-2"
                    >
                      <Save size={15} />
                      {savingType === type ? 'Saving...' : `Save ${type.toUpperCase()} Rule`}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminFareRules;
