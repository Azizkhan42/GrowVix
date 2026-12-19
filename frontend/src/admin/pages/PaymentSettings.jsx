import { useState, useEffect } from 'react';
import {
  Save,
  Phone,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import adminApi from '../services/api';
import { Toast } from '../components/Toast';

export default function PaymentSettings() {
  const [settings, setSettings] = useState({
    easypaisa_enabled: true,
    easypaisa_account_title: '',
    easypaisa_mobile_number: '',
    jazzcash_enabled: true,
    jazzcash_account_title: '',
    jazzcash_mobile_number: '',
    payment_instructions: '',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data } = await adminApi.get('/payment/settings');
      setSettings({
        easypaisa_enabled: data.easypaisa.enabled,
        easypaisa_account_title: data.easypaisa.accountTitle,
        easypaisa_mobile_number: data.easypaisa.mobileNumber,
        jazzcash_enabled: data.jazzcash.enabled,
        jazzcash_account_title: data.jazzcash.accountTitle,
        jazzcash_mobile_number: data.jazzcash.mobileNumber,
        payment_instructions: data.instructions,
      });
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load payment settings' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminApi.post('/admin/payment-settings', {
        easypaisaEnabled: settings.easypaisa_enabled,
        easypaisaAccountTitle: settings.easypaisa_account_title,
        easypaisaMobileNumber: settings.easypaisa_mobile_number,
        jazzcashEnabled: settings.jazzcash_enabled,
        jazzcashAccountTitle: settings.jazzcash_account_title,
        jazzcashMobileNumber: settings.jazzcash_mobile_number,
        paymentInstructions: settings.payment_instructions,
      });
      setToast({ type: 'success', message: 'Payment settings saved successfully.' });
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const toggleMethod = (method) => {
    setSettings((prev) => ({
      ...prev,
      [`${method}_enabled`]: !prev[`${method}_enabled`],
    }));
  };

  if (loading) {
    return (
      <div className="glass-card p-6 md:p-8 animate-pulse">
        <h2 className="text-lg font-semibold text-slate-900 mb-6">Payment Settings</h2>
        <div className="space-y-6">
          {[1, 2].map((i) => (
            <div key={i} className="border border-slate-200 rounded-xl p-5 bg-slate-100">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-5 w-20 bg-slate-300 rounded" />
                  <div className="space-y-1">
                    <div className="h-4 w-24 bg-slate-300 rounded" />
                    <div className="h-3 w-40 bg-slate-300 rounded" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-16 bg-slate-300 rounded-full" />
                  <div className="relative inline-flex w-11 h-6 shrink-0 cursor-pointer rounded-full border-2 border-slate-300 bg-slate-200">
                    <span className="block h-4 w-4 rounded-full bg-white shadow translate-x-1" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="h-10 bg-slate-300 rounded-lg" />
                  <div className="h-4 w-3/4 bg-slate-300 rounded" />
                </div>
                <div className="space-y-2">
                  <div className="h-10 bg-slate-300 rounded-lg" />
                  <div className="h-4 w-3/4 bg-slate-300 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Payment Settings</h1>
          <p className="text-slate-500">Configure Easypaisa and JazzCash payment details for customers</p>
        </div>
      </div>

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="glass-card p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6">Payment Methods</h2>
        <div className="space-y-6">
          {['easypaisa', 'jazzcash'].map((method) => {
            const enabled = settings[`${method}_enabled`];
            const accountTitle = settings[`${method}_account_title`];
            const mobileNumber = settings[`${method}_mobile_number`];
            return (
              <div key={method} className="border border-slate-200 rounded-xl p-5 bg-white">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Phone size={20} className={method === 'easypaisa' ? 'text-blue-500' : 'text-indigo-500'} />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 capitalize">{method}</h3>
                      <p className="text-xs text-slate-500">Manual payment method</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">{enabled ? 'Enabled' : 'Disabled'}</span>
                    <button
                      onClick={() => toggleMethod(method)}
                      className={`relative inline-flex w-11 h-6 shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-violet-500 ${enabled ? 'border-violet-500 bg-violet-500' : 'border-slate-300 bg-slate-200'}`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white shadow ring-0 ring-white transition-transform duration-300 ease-in-out ${enabled ? 'translate-x-6' : 'translate-x-1'}`}
                      />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Account Title</label>
                    <input
                      type="text"
                      placeholder="Account holder name"
                      value={accountTitle}
                      onChange={(e) => setSettings({ ...settings, [`${method}_account_title`]: e.target.value })}
                      disabled={!enabled}
                      className={`w-full rounded-lg border p-2.5 text-slate-900 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100 ${!enabled ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white text-slate-900'}`}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Mobile Number</label>
                    <input
                      type="text"
                      placeholder="03XX-XXXXXXX"
                      value={mobileNumber}
                      onChange={(e) => setSettings({ ...settings, [`${method}_mobile_number`]: e.target.value })}
                      disabled={!enabled}
                      className={`w-full rounded-lg border p-2.5 text-slate-900 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100 ${!enabled ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white text-slate-900'}`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-6 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Payment Instructions</h3>
          <textarea
            rows={4}
            placeholder="Instructions shown to customers before payment (e.g. transfer exact amount, include transaction ID)..."
            value={settings.payment_instructions}
            onChange={(e) => setSettings({ ...settings, payment_instructions: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-900 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100 resize-y"
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="mt-6 gradient-brand text-white px-6 py-3 rounded-lg font-semibold transition disabled:opacity-70 hover:opacity-95 flex items-center gap-2 shadow-lg"
        >
          {saving ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save size={16} /> Save Settings
            </>
          )}
        </button>
      </div>
    </div>
  );
}
