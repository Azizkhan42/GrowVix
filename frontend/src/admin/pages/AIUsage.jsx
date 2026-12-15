import { useState, useEffect } from 'react';
import {
  TrendingUp,
  BarChart3,
  Users,
  Search,
  Filter,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import adminApi from '../services/api';
import { Toast } from '../components/Toast';

export default function AdminAIUsage() {
  const [usage, setUsage] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ userId: '', year: '', month: '' });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.userId, filters.year, filters.month, pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usageRes, statsRes] = await Promise.all([
        adminApi.get('/admin/ai-usage', {
          params: { page: pagination.page, limit: pagination.limit, ...filters },
        }),
        adminApi.get('/admin/ai-usage/stats'),
      ]);
      setUsage(usageRes.data.usage);
      setPagination((prev) => ({ ...prev, total: usageRes.data.pagination.total, pages: usageRes.data.pagination.pages }));
      setStats(usageRes.data.totals);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load AI usage' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">AI Usage Management</h1>
        <p className="text-slate-500">Monitor AI content and image generation usage across the platform</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-violet-500 uppercase tracking-wider">Total AI Content</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.content?.toLocaleString() ?? 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-blue-500 uppercase tracking-wider">Total AI Images</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.images?.toLocaleString() ?? 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-orange-500 uppercase tracking-wider">Competitor Analyses</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.competitors?.toLocaleString() ?? 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">Scheduled Posts</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.posts?.toLocaleString() ?? 0}</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter by user..."
              value={filters.userId}
              onChange={(e) => setFilters({ ...filters, userId: e.target.value, page: 1 })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <input
            type="number"
            placeholder="Year"
            value={filters.year}
            onChange={(e) => setFilters({ ...filters, year: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          />
          <input
            type="number"
            placeholder="Month (1-12)"
            min="1"
            max="12"
            value={filters.month}
            onChange={(e) => setFilters({ ...filters, month: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">User</th>
                <th className="pb-3 px-4">Plan</th>
                <th className="pb-3 px-4">Year/Month</th>
                <th className="pb-3 px-4 text-right">AI Content</th>
                <th className="pb-3 px-4 text-right">AI Images</th>
                <th className="pb-3 px-4 text-right">Competitors</th>
                <th className="pb-3 px-4 text-right">Scheduled Posts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading usage data...</td></tr>
              ) : usage.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">No usage records found</td></tr>
              ) : (
                usage.map((u) => (
                  <tr key={`${u.userId}_${u.year}_${u.month}`} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{u.userId?.name || 'Unknown'}</p>
                        <p className="text-xs text-slate-500 truncate">{u.userId?.email || '-'}</p>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{u.userId?.plan?.charAt(0).toUpperCase() + u.userId?.plan.slice(1) || 'Free'}</td>
                    <td className="p-4 text-sm text-slate-600">{u.month}/{u.year}</td>
                    <td className="p-4 text-right text-sm text-slate-700">{u.aiContentGenerations}</td>
                    <td className="p-4 text-right text-sm text-slate-700">{u.aiImageGenerations}</td>
                    <td className="p-4 text-right text-sm text-slate-700">{u.competitorAnalyses}</td>
                    <td className="p-4 text-right text-sm text-slate-700">{u.scheduledPosts}</td>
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
