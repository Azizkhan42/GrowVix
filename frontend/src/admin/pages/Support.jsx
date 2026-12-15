import { useState, useEffect } from 'react';
import {
  Activity,
  FileText,
  Search,
  Filter,
  Edit2,
  Trash2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Mail,
} from 'lucide.react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

const STATUS_COLORS = {
  open: 'bg-amber-50 text-amber-600',
  in_progress: 'bg-blue-50 text-blue-600',
  resolved: 'bg-emerald-50 text-emerald-600',
  closed: 'bg-slate-50 text-slate-600',
};

const PRIORITY_COLORS = {
  low: 'bg-slate-50 text-slate-600',
  medium: 'bg-blue-50 text-blue-600',
  high: 'bg-orange-50 text-orange-600',
  urgent: 'bg-rose-50 text-rose-600',
};

export default function AdminSupport() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.status, filters.priority, pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ticketsRes, statsRes] = await Promise.all([
        adminApi.get('/admin/support/tickets', {
          params: { page: pagination.page, limit: pagination.limit, status: filters.status, priority: filters.priority },
        }),
        adminApi.get('/admin/support/stats'),
      ]);
      setTickets(ticketsRes.data.tickets);
      setPagination((prev) => ({ ...prev, total: ticketsRes.data.pagination.total, pages: ticketsRes.data.pagination.pages }));
      setStats(statsRes.data);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load support tickets' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (ticket, field, value) => {
    try {
      await adminApi.patch(`/admin/support/tickets/${ticket._id}`, { [field]: value });
      setToast({ type: 'success', message: 'Ticket updated' });
      loadData();
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to update ticket' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Support & Feedback</h1>
        <p className="text-slate-500">Manage user support tickets and feedback</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalTickets}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider">Open</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.openTickets}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-blue-500 uppercase tracking-wider">In Progress</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.inProgressTickets}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">Resolved</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.resolvedTickets}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Closed</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.closedTickets}</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">Subject</th>
                <th className="pb-3 px-4">User</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Priority</th>
                <th className="pb-3 px-4">Created</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading tickets...</td></tr>
              ) : tickets.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">No support tickets found</td></tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate max-w-xs">{t.subject}</p>
                        <p className="text-xs text-slate-500 truncate max-w-xs">{t.description?.slice(0, 80)}...</p>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{t.userId?.name || 'Unknown'}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[t.status] || 'bg-slate-50 text-slate-600'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${PRIORITY_COLORS[t.priority] || 'bg-slate-50 text-slate-600'}`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-slate-500">{t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '-'}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleUpdate(t, 'status', t.status === 'open' ? 'in_progress' : t.status === 'in_progress' ? 'resolved' : 'closed')}
                        className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                      >
                        <Edit2 size={16} />
                      </button>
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
