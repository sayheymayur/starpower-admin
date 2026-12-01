import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../services/api/base';
import { InstantPricingConfig, instantPricingAPI } from '../services/api/instantPricing';
import Button from './ui/button/Button';
import Input from './form/input/InputField';
import Label from './form/Label';

const MAX_RATE = 100_000;

/** Per-minute rate for Instant calls and chats, the same for every astrologer. */
export default function InstantPricingSection() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [serverConfig, setServerConfig] = useState<InstantPricingConfig | null>(null);
  const [defaults, setDefaults] = useState<InstantPricingConfig | null>(null);
  const [rate, setRate] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await instantPricingAPI.get();
      setServerConfig(res.data.config);
      setDefaults(res.data.defaults ?? null);
      setRate(String(res.data.config.ratePerMinuteInr));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load instant rate');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!success) return;
    const t = window.setTimeout(() => setSuccess(null), 4000);
    return () => window.clearTimeout(t);
  }, [success]);

  const isDirty = serverConfig != null && Number(rate) !== serverConfig.ratePerMinuteInr;

  const onSave = async () => {
    const next = Number(rate);
    if (!Number.isInteger(next) || next < 1 || next > MAX_RATE) {
      setError(`Rate must be a whole number between ₹1 and ₹${MAX_RATE.toLocaleString('en-IN')}`);
      return;
    }
    try {
      setSaving(true);
      setError(null);
      const res = await instantPricingAPI.update({ ratePerMinuteInr: next });
      setServerConfig(res.data.config);
      setRate(String(res.data.config.ratePerMinuteInr));
      setSuccess('Instant rate updated — applies to calls and chats started from now on');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to update instant rate');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800 overflow-hidden">
      <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-700">
        <h2 className="font-semibold text-gray-900 dark:text-white">Default astrologer rate</h2>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          Per-minute rate for astrologers who have not set their own (they choose ₹50–₹150 in steps of ₹5,
          in the app or on their admin page). It prices Instant calls and bookings (rate × minutes).
          Calls already in progress keep the rate they started with.
        </p>
      </div>

      <div className="p-5 space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-200">
            {success}
          </div>
        )}

        <div className="max-w-xs">
          <Label>Rate per minute</Label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">₹</span>
            <Input
              type="number"
              min="1"
              max={String(MAX_RATE)}
              value={rate}
              onChange={(e) => {
                setRate(e.target.value);
                setError(null);
              }}
              disabled={loading || saving}
              className="pl-8"
            />
          </div>
          {defaults && <p className="mt-1 text-xs text-gray-400">Default: ₹{defaults.ratePerMinuteInr}/min</p>}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void onSave()} disabled={loading || saving || !isDirty}>
            {saving ? 'Saving…' : 'Save rate'}
          </Button>
          {isDirty && (
            <button
              type="button"
              onClick={() => {
                if (serverConfig) setRate(String(serverConfig.ratePerMinuteInr));
                setError(null);
              }}
              disabled={saving}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
