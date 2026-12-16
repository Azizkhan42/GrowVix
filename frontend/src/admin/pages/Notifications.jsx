import { useState, useEffect } from 'react';
import {
  Bell,
  Send,
  FileText,
  Search,
  Plus,
  Edit2,
  Trash2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

export default function AdminNotifications() {
  const [announcements, setAnnouncements] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ active: '' });
  const [loading, setLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', message: '', targetPlan: '', targetRole: '' });

  useEffect(() => {
    loadAnnouncements();
  }, [filters.active, pagination.page]);

  const loadAnnouncements = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: pagination.page, limit: pagination.limit, ...(filters.active !== '' && { active: filters.active }) });
      const { data } = await adminApi.get(`/admin/announcements?${params}`);
      setAnnouncements(data.announcements);
      setPagination((prev) => ({ ...prev, total: data.pagination.total, pages: data.pagination.pages }));
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load announcements' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await adminApi.post('/admin/announcements', newAnnouncement);
      setToast({ type: 'success', message: 'Announcement created' });
      setNewAnnouncement({ title: '', message: '', targetPlan: '', targetRole: '' });
      loadAnnouncements();
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to create announcement' });
    }
  };

  const handleToggle = async (id, isActive) => {
    try {
      await adminApi.patch(`/admin/announcements/${id}`, { isActive: !isActive });
      setToast({ type: 'success', message: 'Announcement updated' });
      loadAnnouncements();
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to update announcement' });
    }
  };

  const handleDelete = async (id) => {
    setConfirmDialog({
      open: true,
      title: 'Delete Announcement',
      message: 'Are you sure you want to delete this announcement?',
      onConfirm: async () => {
        try {
          await adminApi.delete(`/admin/announcements/${id}`);
          setToast({ type: 'success', message: 'Announcement deleted' });
          loadAnnouncements();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to delete announcement' });
        } finally {
          setConfirmDialog(null);
        }
      },
      destructive: true,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Platform Notifications</h1>
          <p className="text-slate-500">Create and manage platform announcements</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">Create Announcement</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input
            placeholder="Title"
            value={newAnnouncement.title}
            onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          />
          <input
            placeholder="Message"
            value={newAnnouncement.message}
            onChange={(e) => setNewAnnouncement({ ...newAnnouncement, message: e.target.value })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          />
          <button
            onClick={handleCreate}
            className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition"
          >
            <Plus size={16} /> Publish
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-900">Announcements</h2>
          <select
            value={filters.active}
            onChange={(e) => setFilters({ ...filters, active: e.target.value, page: 1 })}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 pl-3 pr-10 text-xs text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">Title</th>
                <th className="pb-3 px-4">Message</th>
                <th className="pb-3 px-4">Target</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Created</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading announcements...</td></tr>
              ) : announcements.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">No announcements found</td></tr>
              ) : (
                announcements.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <p className="text-sm font-medium text-slate-900 truncate max-w-xs">{a.title}</p>
                    </td>
                    <td className="p-4 text-sm text-slate-600 truncate max-w-xs">{a.message}</td>
                    <td className="p-4 text-sm text-slate-500">
                      {a.metadata?.targetPlan || 'All plans'} • {a.metadata?.targetRole || 'All roles'}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        a.isActive !== false ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                      }`}>{a.isActive !== false ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="p-4 text-sm text-slate-500">{a.createdAt ? new Date(a.createdAt).toLocaleDateString() : '-'}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleToggle(a._id, a.isActive !== false)}
                        className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                      >
                        <CheckCircle2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(a._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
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
