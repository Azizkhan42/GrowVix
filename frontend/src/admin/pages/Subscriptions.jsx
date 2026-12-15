import { useState, useEffect } from 'react';
import {
  CreditCard,
  Clock,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  MoreHorizontal,
} from 'lucide-react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

const STATUS_COLORS = {
  active: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700',
  cancelled: 'bg-rose-50 text-rose-700',
  past_due: 'bg-orange-50 text-orange-700',
};

export default function AdminSubscriptions() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ status: '', planId: '', search: '' });
  const [loading, setLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.status, filters.planId, filters.search, pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [subsRes, statsRes] = await Promise.all([
        adminApi.get('/admin/subscriptions', {
          params: { page: pagination.page, limit: pagination.limit, ...filters },
        }),
        adminApi.get('/admin/subscriptions/stats'),
      ]);
      setSubscriptions(subsRes.data.subscriptions);
      setPagination((prev) => ({ ...prev, total: subsRes.data.pagination.total, pages: subsRes.data.pagination.pages }));
      setStats(statsRes.data);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load subscriptions' });
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (sub) => {
    setConfirmDialog({
      open: true,
      title: 'Activate Subscription',
      message: `Activate the ${sub.planName || sub.planId} subscription for ${sub.userId?.name || 'Unknown User'}?`,
      onConfirm: async () => {
        try {
          await adminApi.post('/admin/subscriptions/activate', { userId: sub.userId._id || sub.userId });
          setToast({ type: 'success', message: 'Subscription activated successfully' });
          loadData();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to activate subscription' });
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  const handleUpdate = async (sub, field, value) => {
    try {
      await adminApi.patch(`/admin/subscriptions/${sub._id}`, { [field]: value });
      setToast({ type: 'success', message: 'Subscription updated' });
      loadData();
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to update subscription' });
    }
  };

  const statusBadge = (status) => {
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[status] || 'bg-slate-50 text-slate-600'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Subscription Management</h1>
          <p className="text-slate-500">View and manage all platform subscriptions</p>
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalSubscriptions}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">Active</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.activeSubscriptions}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider">Pending</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.pendingSubscriptions}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider">Cancelled</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.cancelledSubscriptions}</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
            <option value="past_due">Past Due</option>
          </select>
          <select
            value={filters.planId}
            onChange={(e) => setFilters({ ...filters, planId: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Plans</option>
            <option value="free">Free</option>
            <option value="pro">Professional</option>
            <option value="agency">Business</option>
          </select>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">User</th>
                <th className="pb-3 px-4">Plan</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Amount</th>
                <th className="pb-3 px-4">Start Date</th>
                <th className="pb-3 px-4">Expiry Date</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading subscriptions...</td></tr>
              ) : subscriptions.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">No subscriptions found</td></tr>
              ) : (
                subscriptions.map((sub) => (
                  <tr key={sub._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{sub.userId?.name || 'Unknown User'}</p>
                        <p className="text-xs text-slate-500 truncate">{sub.userId?.email || '-'}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm font-medium text-slate-700">{sub.planName || sub.planId}</span>
                    </td>
                    <td className="p-4">{statusBadge(sub.status)}</td>
                    <td className="p-4 text-sm text-slate-600">Rs. {sub.monthlyAmount?.toLocaleString() ?? '0'}</td>
                    <td className="p-4 text-sm text-slate-500">
                      {sub.startDate ? new Date(sub.startDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4 text-sm text-slate-500">
                      {sub.expiryDate ? new Date(sub.expiryDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {sub.status === 'pending' && (
                          <button
                            onClick={() => handleActivate(sub)}
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                            title="Activate"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => setConfirmDialog({
                            open: true,
                            title: 'Edit Subscription',
                            message: 'Edit subscription details',
                            onConfirm: () => setConfirmDialog(null),
                          })}
                          className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                          title="Edit"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </div>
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
        />
      )}

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
