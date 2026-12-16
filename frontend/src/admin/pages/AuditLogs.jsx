import { useState, useEffect } from 'react';
import {
  Activity,
  Search,
  Filter,
  Clock,
  User,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import adminApi from '../services/api';
import { Toast } from '../components/Toast';

const ACTION_COLORS = {
  create_user: 'bg-blue-50 text-blue-600',
  update_user: 'bg-blue-50 text-blue-600',
  delete_user: 'bg-rose-50 text-rose-600',
  suspend_user: 'bg-rose-50 text-rose-600',
  activate_user: 'bg-emerald-50 text-emerald-600',
  change_role: 'bg-violet-50 text-violet-600',
  update_subscription: 'bg-amber-50 text-amber-600',
  activate_subscription: 'bg-emerald-50 text-emerald-600',
  update_plan: 'bg-violet-50 text-violet-600',
  create_announcement: 'bg-blue-50 text-blue-600',
  update_setting: 'bg-slate-50 text-slate-600',
  delete_setting: 'bg-rose-50 text-rose-600',
};

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ action: '', adminId: '', startDate: '', endDate: '' });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.action, filters.adminId, filters.startDate, filters.endDate, pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [logsRes, statsRes] = await Promise.all([
        adminApi.get('/admin/audit-logs', {
          params: {
            page: pagination.page,
            limit: pagination.limit,
            ...(filters.action && { action: filters.action }),
            ...(filters.adminId && { adminId: filters.adminId }),
            ...(filters.startDate && { startDate: filters.startDate }),
            ...(filters.endDate && { endDate: filters.endDate }),
          },
        }),
        adminApi.get('/admin/audit-logs/stats'),
      ]);
      setLogs(logsRes.data.logs);
      setPagination((prev) => ({ ...prev, total: logsRes.data.pagination.total, pages: logsRes.data.pagination.pages }));
      setStats(statsRes.data);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load audit logs' });
    } finally {
      setLoading(false);
    }
  };

  const actionBadge = (action) => {
    const color = ACTION_COLORS[action] || 'bg-slate-50 text-slate-600';
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${color}`}>
        {action.replace(/_/g, ' ')}
      </span>
    );
  };

  const successBadge = (success) => (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
      success ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
    }`}>
      {success ? 'Success' : 'Failed'}
    </span>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Audit Logs</h1>
        <p className="text-slate-500">Track administrator actions and platform events</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Actions</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalLogs}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">Successful</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.logsByAction?.filter((a) => a._id.startsWith('create') || a._id.startsWith('activate') || a._id.startsWith('update')).reduce((sum, a) => sum + a.count, 0) || 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider">Failed Actions</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.recentFailedActions?.length || 0}</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <input
            type="text"
            placeholder="Filter by action..."
            value={filters.action}
            onChange={(e) => setFilters({ ...filters, action: e.target.value, page: 1 })}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          />
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          />
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">Action</th>
                <th className="pb-3 px-4">Administrator</th>
                <th className="pb-3 px-4">Target</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-400">Loading audit logs...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-400">No audit logs found</td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">{actionBadge(log.action)}</td>
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate max-w-xs">{log.adminId?.name || 'Unknown Admin'}</p>
                        <p className="text-xs text-slate-500 truncate max-w-xs">{log.adminId?.email || '-'}</p>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600 truncate max-w-xs">
                      {log.targetType} {log.targetId ? `#${String(log.targetId).slice(-6)}` : ''}
                    </td>
                    <td className="p-4">{successBadge(log.success)}</td>
                    <td className="p-4 text-sm text-slate-500">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
