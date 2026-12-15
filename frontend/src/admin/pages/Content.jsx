import { useState, useEffect } from 'react';
import {
  ListChecks,
  FileText,
  Search,
  Filter,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Mail,
  Send,
} from 'lucide.react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

const STATUS_COLORS = {
  draft: 'bg-slate-50 text-slate-600',
  saved: 'bg-blue-50 text-blue-600',
  scheduled: 'bg-amber-50 text-amber-600',
  published: 'bg-emerald-50 text-emerald-600',
};

export default function AdminContent() {
  const [content, setContent] = useState([]);
  const [scheduled, setScheduled] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ status: '', platform: '', search: '' });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.status, filters.platform, filters.search, pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [contentRes, scheduledRes, statsRes] = await Promise.all([
        adminApi.get('/admin/content', {
          params: { page: pagination.page, limit: pagination.limit, status: filters.status, platform: filters.platform, search: filters.search },
        }),
        adminApi.get('/admin/scheduled-posts', { params: { limit: 10 } }),
        adminApi.get('/admin/content/stats'),
      ]);
      setContent(contentRes.data.content);
      setPagination((prev) => ({ ...prev, total: contentRes.data.pagination.total, pages: contentRes.data.pagination.pages }));
      setScheduled(scheduledRes.data.scheduledPosts);
      setStats(statsRes.data);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load content' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setConfirmDialog({
      open: true,
      title: 'Delete Content',
      message: 'Are you sure you want to delete this content record? This cannot be undone.',
      onConfirm: async () => {
        try {
          await adminApi.delete(`/admin/content/${id}`);
          setToast({ type: 'success', message: 'Content deleted' });
          loadData();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to delete content' });
        } finally {
          setConfirmDialog(null);
        }
      },
      destructive: true,
    });
  };

  const statusBadge = (status) => (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[status] || 'bg-slate-50 text-slate-600'}`}>
      {status}
    </>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Content Management</h1>
        <p className="text-slate-500">Monitor generated and scheduled content across the platform</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Content</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalContent}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Published</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.publishedContent}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider">Scheduled</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.scheduledContent}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider">Failed</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.failedPosts}</p>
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
            <option value="draft">Draft</option>
            <option value="saved">Saved</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
          </select>
          <select
            value={filters.platform}
            onChange={(e) => setFilters({ ...filters, platform: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Platforms</option>
            <option value="instagram">Instagram</option>
            <option value="linkedin">LinkedIn</option>
            <option value="facebook">Facebook</option>
          </select>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search caption or topic..."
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
                <th className="pb-3 px-4">Content</th>
                <th className="pb-3 px-4">Owner</th>
                <th className="pb-3 px-4">Platform</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Created</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading content...</td></tr>
              ) : content.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">No content found</td></tr>
              ) : (
                content.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{c.topic || c.caption?.slice(0, 50)}</p>
                        <p className="text-xs text-slate-500 truncate">{c.caption?.slice(0, 100)}...</p>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{c.userId?.name || 'Unknown'}</td>
                    <td className="p-4 text-sm text-slate-600 capitalize">{c.platform}</td>
                    <td className="p-4">{statusBadge(c.status)}</td>
                    <td className="p-4 text-sm text-slate-500">{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '-'}</td>
                    <td className="p-4 text-right"></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">Recent Scheduled Posts</h2>
        <div className="space-y-3">
          {scheduled.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">No scheduled posts</p>
          ) : (
            scheduled.map((p) => (
              <div key={p._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{p.title || p.content?.slice(0, 50)}</p>
                  <p className="text-xs text-slate-500">{p.platform} • {p.status}</p>
                </div>
                <span className={`text-xs font-semibold capitalize px-2 py-0.5 rounded-full ${
                  p.status === 'published' ? 'bg-emerald-50 text-emerald-600' :
                  p.status === 'failed' ? 'bg-rose-50 text-rose-600' :
                  'bg-slate-100 text-slate-600'
                }`}>{p.status}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {confirmDialog && (
        <ConfirmDialog
          open={confirmDialog.open}
          title={confirmDialog.title}
          message={confirmDialog.message}
          onConfirm={() => confirmDialog.onConfirm()}
          onClose={() => setConfirmDialog(null)}
          destructive={confirmDialog.destructive}
        />
      )}

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
