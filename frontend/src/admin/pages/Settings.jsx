import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Shield,
  Eye,
  EyeOff,
  Plus,
  Save,
  Search,
} from 'lucide.react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

const SETTING_GROUPS = {
  general: 'General Settings',
  feature_flags: 'Feature Controls',
  usage: 'Usage Settings',
  integration: 'Integration Monitoring',
};

export default function AdminSettings() {
  const [settings, setSettings] = useState([]);
  const [featureFlags, setFeatureFlags] = useState({});
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadSettings();
    loadFeatureFlags();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data } = await adminApi.get('/admin/settings');
      setSettings(data.settings);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load settings' });
    } finally {
      setLoading(false);
    }
  };

  const loadFeatureFlags = async () => {
    try {
      const { data } = await adminApi.get('/admin/settings/feature-flags');
      setFeatureFlags(data.flags);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load feature flags' });
    }
  };

  const handleUpdateSetting = async (key) => {
    const setting = settings.find((s) => s.key === key);
    if (!setting) return;
    try {
      await adminApi.patch(`/admin/settings/${key}`, { value: setting.value, category: setting.category });
      setToast({ type: 'success', message: 'Setting updated' });
      setEditing(null);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to update setting' });
    }
  };

  const handleUpdateFeatureFlag = async (key, value) => {
    try {
      await adminApi.patch(`/admin/settings/feature-flags/${key}`, { value });
      setFeatureFlags((prev) => ({ ...prev, [key]: value }));
      setToast({ type: 'success', message: 'Feature flag updated' });
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to update feature flag' });
    }
  };

  const isSensitive = (key) => {
    const sensitiveKeys = ['gemini_api_key', 'apify_api_token', 'cloudflare_api_token', 'facebook_client_secret', 'linkedin_client_secret', 'jwt_secret'];
    return sensitiveKeys.includes(key);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">System Settings</h1>
        <p className="text-slate-500">Configure platform settings and feature controls</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-6">Feature Controls</h2>
        <div className="space-y-4">
          {[
            { key: 'ai_content_generation', label: 'AI Content Generation', description: 'Enable/disable AI content generation platform-wide' },
            { key: 'ai_image_generation', label: 'AI Image Generation', description: 'Enable/disable AI image generation platform-wide' },
            { key: 'competitor_analysis', label: 'Competitor Analysis', description: 'Enable/disable competitor analysis platform-wide' },
            { key: 'social_publishing', label: 'Social Publishing', description: 'Enable/disable social media publishing platform-wide' },
            { key: 'user_registration', label: 'User Registration', description: 'Enable/disable new user registration' },
            { key: 'maintenance_mode', label: 'Maintenance Mode', description: 'Enable maintenance mode (admins retain access)' },
          ].map((flag) => (
            <div key={flag.key} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white">
              <div>
                <p className="text-sm font-medium text-slate-900">{flag.label}</p>
                <p className="text-xs text-slate-500">{flag.description}</p>
              </div>
              <button
                onClick={() => handleUpdateFeatureFlag(flag.key, !featureFlags[flag.key])}
                className={`relative inline-flex w-11 h-6 shrink-0 rounded-full p-1 transition-colors ${
                  featureFlags[flag.key] ? 'bg-violet-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow-md transition-transform ${
                    featureFlags[flag.key] ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-6">Platform Settings</h2>
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading settings...</div>
        ) : (
          <div className="space-y-4">
            {settings.map((s) => {
              const sensitive = isSensitive(s.key);
              const displayValue = sensitive ? '***HIDDEN***' : s.value;
              const isEditing = editing?.id === s.key;
              return (
                <div key={s.key} className="p-4 rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">{s.key.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-slate-500">{SETTING_GROUPS[s.category] || s.category}</p>
                    </div>
                    {sensitive && (
                      <span className="text-xs text-amber-500 flex items-center gap-1">
                        <EyeOff size={14} /> Sensitive
                      </span>
                    )}
                  </div>
                  {isEditing ? (
                    <input
                      type={sensitive ? 'password' : 'text'}
                      value={s.value}
                      onChange={(e) => setSettings(settings.map((x) => x.key === s.key ? { ...x, value: e.target.value } : x))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
                    />
                  ) : (
                    <span className="text-sm text-slate-600 break-all">{displayValue}</span>
                  )}
                  <div className="mt-3 flex items-center gap-2">
                    {!isEditing && (
                      <button
                        onClick={() => setEditing({ id: s.key })}
                        className="text-xs text-violet-600 hover:text-violet-700 font-medium"
                      >
                        Edit
                      </button>
                    )}
                    {isEditing && (
                      <>
                        <button
                          onClick={() => handleUpdateSetting(s.key)}
                          className="text-xs text-violet-600 hover:text-violet-700 font-medium"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditing(null)}
                          className="text-xs text-slate-500 hover:text-slate-700 font-medium"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {confirmDialog && (
        <ConfirmDialog
          open={confirmDialog.open}
          title={confirmDialog.title}
          message={confirmDialog.message}
          onConfirm={confirmDialog.onConfirm}
          onClose={() => setConfirmDialog(null)}
          destructive={confirmDialog.destructive}
        />
      )}

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
