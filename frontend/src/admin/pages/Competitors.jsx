import { useState, useEffect } from 'react';
import {
  FileText,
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

export default function AdminCompetitors() {
  const [competitors, setCompetitors] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.search, filters.status, pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [compRes, analysisRes, statsRes] = await Promise.all([
        adminApi.get('/admin/competitors', {
          params: { page: pagination.page, limit: pagination.limit, search: filters.search, status: filters.status },
        }),
        adminApi.get('/admin/competitors/analyses', { params: { limit: 10 } }),
        adminApi.get('/admin/competitors/stats'),
      ]);
      setCompetitors(compRes.data.competitors);
      setPagination((prev) => ({ ...prev, total: compRes.data.pagination.total, pages: compRes.data.pagination.pages }));
      setAnalyses(analysisRes.data.analyses);
      setStats(statsRes.data);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load competitor data' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Competitor Analysis</h1>
        <p className="text-slate-500">Monitor competitor tracking and analysis across the platform</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Competitors</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalCompetitors}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Analyses</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalAnalyses}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">Active</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.activeCompetitors}</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search competitor name..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Archived">Archived</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">Competitor</th>
                <th className="pb-3 px-4">Industry</th>
                <th className="pb-3 px-4">Owner</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Added</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading competitors...</td></tr>
              ) : competitors.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">No competitors found</td></tr>
              ) : (
                competitors.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{c.name}</p>
                        <p className="text-xs text-slate-500 truncate">{c.website || '-'}</p>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{c.industry || 'N/A'}</td>
                    <td className="p-4 text-sm text-slate-600">{c.userId?.name || 'Unknown'}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        c.status === 'Active' ? 'bg-emerald-50 text-emerald-600' :
                        c.status === 'Paused' ? 'bg-amber-50 text-amber-600' :
                        'bg-rose-50 text-rose-600'
                      }`}>{c.status}</span>
                    </td>
                    <td className="p-4 text-sm text-slate-500">{c.addedAt ? new Date(c.addedAt).toLocaleDateString() : '-'}</td>
                    <td className="p-4 text-right"></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">Recent Analyses</h2>
        <div className="space-y-3">
          {analyses.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">No analyses found</p>
          ) : (
            analyses.map((a) => (
              <div key={a._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{a.competitorId?.name || 'Unknown Competitor'}</p>
                  <p className="text-xs text-slate-500">{a.analysisType} analysis</p>
                </div>
                <span className="text-xs text-slate-500">{a.calculatedAt ? new Date(a.calculatedAt).toLocaleDateString() : '-'}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
