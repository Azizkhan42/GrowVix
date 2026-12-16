import { useState, useEffect } from 'react';
import {
  Send,
  Users,
  Search,
  Filter,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

const PLATFORM_ICONS = {
  facebook: <div className="flex h-6 w-6 items-center justify-center rounded bg-blue-600 text-white text-xs font-bold">f</div>,
  instagram: <div className="flex h-6 w-6 items-center justify-center rounded bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 text-white text-xs">📷</div>,
  linkedin: <div className="flex h-6 w-6 items-center justify-center rounded bg-blue-700 text-white text-xs font-bold">in</div>,
};

export default function AdminSocialAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({ platform: '', isConnected: '' });
  const [loading, setLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.platform, filters.isConnected]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [accRes, statsRes] = await Promise.all([
        adminApi.get('/admin/social-accounts', {
          params: { page: 1, limit: 100, platform: filters.platform, isConnected: filters.isConnected },
        }),
        adminApi.get('/admin/social-accounts/stats'),
      ]);
      setAccounts(accRes.data.socialAccounts);
      setStats(statsRes.data);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load social accounts' });
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async (id) => {
    setConfirmDialog({
      open: true,
      title: 'Disconnect Social Account',
      message: 'Are you sure you want to disconnect this social account? The user will need to re-authenticate.',
      onConfirm: async () => {
        try {
          await adminApi.delete(`/admin/social-accounts/${id}`);
          setToast({ type: 'success', message: 'Social account disconnected' });
          loadData();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to disconnect' });
        } finally {
          setConfirmDialog(null);
        }
      },
      destructive: true,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Social Integrations</h1>
        <p className="text-slate-500">Monitor connected social media accounts and integrations</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Connections</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalConnections}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">Connected</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.connectedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider">Disconnected</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.disconnectedCount}</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <select
            value={filters.platform}
            onChange={(e) => setFilters({ ...filters, platform: e.target.value })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Platforms</option>
            <option value="facebook">Facebook</option>
            <option value="instagram">Instagram</option>
            <option value="linkedin">LinkedIn</option>
          </select>
          <select
            value={filters.isConnected}
            onChange={(e) => setFilters({ ...filters, isConnected: e.target.value })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Connections</option>
            <option value="true">Connected</option>
            <option value="false">Disconnected</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">Platform</th>
                <th className="pb-3 px-4">Account</th>
                <th className="pb-3 px-4">Owner</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Connected</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading social accounts...</td></tr>
              ) : accounts.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">No social accounts found</td></tr>
              ) : (
                accounts.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">{PLATFORM_ICONS[a.platform] || <span className="text-slate-400">{a.platform}</span>}</td>
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{a.accountName || a.accountId || 'Unknown'}</p>
                        <p className="text-xs text-slate-500 truncate">{a.platform}</p>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{a.userId?.name || 'Unknown'}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        a.isConnected === false ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
                      }`}>{a.isConnected === false ? 'Disconnected' : 'Connected'}</span>
                    </td>
                    <td className="p-4 text-sm text-slate-500">{a.connectedAt ? new Date(a.connectedAt).toLocaleDateString() : '-'}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleDisconnect(a._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Disconnect"
                      >
                        <Mail size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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
