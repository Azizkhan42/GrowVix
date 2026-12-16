import { useState, useEffect } from 'react';
import {
  Layers,
  Building,
  User,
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

export default function AdminBusinesses() {
  const [businesses, setBusinesses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', category: '' });
  const [loading, setLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadBusinesses();
  }, [filters.search, filters.category, pagination.page]);

  const loadBusinesses = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...(filters.search && { search: filters.search }),
        ...(filters.category && { category: filters.category }),
      });
      const { data } = await adminApi.get(`/admin/businesses?${params}`);
      setBusinesses(data.businesses);
      setPagination((prev) => ({ ...prev, total: data.pagination.total, pages: data.pagination.pages }));
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load businesses' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (business) => {
    setConfirmDialog({
      open: true,
      title: business.isActive === false ? 'Activate Business' : 'Suspend Business',
      message: `Are you sure you want to ${business.isActive === false ? 'activate' : 'suspend'} the business profile "${business.businessName}"?`,
      onConfirm: async () => {
        try {
          await adminApi.patch(`/admin/businesses/${business._id}/status`, {});
          setToast({ type: 'success', message: `Business ${business.isActive === false ? 'activated' : 'suspended'} successfully` });
          loadBusinesses();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to update business' });
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  const handleDelete = async (business) => {
    setConfirmDialog({
      open: true,
      title: 'Delete Business Profile',
      message: `Are you sure you want to permanently delete "${business.businessName}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await adminApi.delete(`/admin/businesses/${business._id}`);
          setToast({ type: 'success', message: 'Business profile deleted' });
          loadBusinesses();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to delete business' });
        } finally {
          setConfirmDialog(null);
        }
      },
      destructive: true,
    });
  };

  const statusBadge = (isActive) => (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isActive === false ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
      {isActive === false ? 'Suspended' : 'Active'}
    </span>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Business Profiles</h1>
          <p className="text-slate-500">Manage and monitor business profiles on the platform</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search business name or industry..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <input
            type="text"
            placeholder="Filter by industry..."
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">Business</th>
                <th className="pb-3 px-4">Owner</th>
                <th className="pb-3 px-4">Industry</th>
                <th className="pb-3 px-4">Plan</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Created</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading businesses...</td></tr>
              ) : businesses.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">No business profiles found</td></tr>
              ) : (
                businesses.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{b.businessName || 'Unnamed Business'}</p>
                        <p className="text-xs text-slate-500 truncate">{b.industry || 'N/A'}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{b.userId?.name || 'Unknown'}</p>
                        <p className="text-xs text-slate-500 truncate">{b.userId?.email || '-'}</p>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{b.industry || 'N/A'}</td>
                    <td className="p-4 text-sm text-slate-600">{b.userId?.plan?.charAt(0).toUpperCase() + b.userId?.plan.slice(1) || 'Free'}</td>
                    <td className="p-4">{statusBadge(b.isActive)}</td>
                    <td className="p-4 text-sm text-slate-500">
                      {b.createdAt ? new Date(b.createdAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleToggle(b)}
                          className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                          title={b.isActive === false ? 'Activate' : 'Suspend'}
                        >
                          {b.isActive === false ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                        </button>
                        <button
                          onClick={() => handleDelete(b)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Delete"
                        >
                          <Mail size={16} />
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
          destructive={confirmDialog.destructive}
        />
      )}

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
