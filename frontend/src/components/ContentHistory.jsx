import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Search,
  Filter,
  X,
  Trash2,
  Copy,
  Edit3,
  Link,
  Share2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';

const PLATFORMS = ['instagram', 'linkedin', 'facebook'];
const STATUSES = ['draft', 'saved', 'scheduled', 'published'];

const STATUS_CONFIG = {
  draft: { label: 'Draft', color: 'text-slate-600', bg: 'bg-slate-50', dot: 'bg-slate-400' },
  saved: { label: 'Saved', color: 'text-blue-600', bg: 'bg-blue-50', dot: 'bg-blue-400' },
  scheduled: { label: 'Scheduled', color: 'text-amber-600', bg: 'bg-amber-50', dot: 'bg-amber-400' },
  published: { label: 'Published', color: 'text-emerald-600', bg: 'bg-emerald-50', dot: 'bg-emerald-400' },
};

const PLATFORM_LABEL = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
};

export default function ContentHistory() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const [editForm, setEditForm] = useState({
    caption: '',
    topic: '',
    hashtags: '',
    imageUrl: '',
    contentType: '',
    objective: '',
    tone: '',
    platform: '',
    status: '',
  });
  const [editing, setEditing] = useState(false);

  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 4000);
  };

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit,
        ...(platformFilter !== 'all' ? { platform: platformFilter } : {}),
        ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
        ...(dateFilter ? { date: dateFilter } : {}),
      };
      if (search) params.search = search;

      const { data } = await api.get('/content', { params });
      setItems(data.content || []);
      setTotal(data.total || 0);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load content history';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, limit, platformFilter, statusFilter, dateFilter, search]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setPlatformFilter('all');
    setStatusFilter('all');
    setDateFilter('');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const openView = (item) => {
    setSelectedItem(item);
    setViewOpen(true);
  };

  const openEdit = (item) => {
    setSelectedItem(item);
    setEditForm({
      caption: item.caption || '',
      topic: item.topic || '',
      hashtags: Array.isArray(item.hashtags) ? item.hashtags.join(' ') : String(item.hashtags || ''),
      imageUrl: item.imageUrl || '',
      contentType: item.contentType || '',
      objective: item.objective || '',
      tone: item.tone || '',
      platform: item.platform || '',
      status: item.status || '',
    });
    setEditing(false);
    setEditOpen(true);
  };

  const openDelete = (item) => {
    setSelectedItem(item);
    setDeleteOpen(true);
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text || '');
    showToast('Copied to clipboard');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    setEditing(true);
    try {
      const { data } = await api.put(`/content/${selectedItem._id}`, {
        caption: editForm.caption,
        topic: editForm.topic,
        hashtags: editForm.hashtags.split(/\s+/).filter(Boolean).map((t) => (t.startsWith('#') ? t.slice(1) : t)),
        imageUrl: editForm.imageUrl,
        contentType: editForm.contentType,
        objective: editForm.objective,
        tone: editForm.tone,
        platform: editForm.platform,
        status: editForm.status,
      });
      setItems((prev) => prev.map((item) => (item._id === data._id ? data : item)));
      setEditOpen(false);
      setSelectedItem(null);
      showToast('Content updated successfully');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save changes');
    } finally {
      setEditing(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedItem) return;
    try {
      await api.delete(`/content/${selectedItem._id}`);
      setItems((prev) => prev.filter((item) => item._id !== selectedItem._id));
      setTotal((prev) => Math.max(0, prev - 1));
      setDeleteOpen(false);
      setSelectedItem(null);
      showToast('Content deleted');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete content');
    } finally {
      setDeleteOpen(false);
      setSelectedItem(null);
    }
  };

  const handleDuplicate = async (item) => {
    try {
      const { data } = await api.post('/content', {
        caption: item.caption,
        topic: item.topic,
        hashtags: Array.isArray(item.hashtags) ? item.hashtags : String(item.hashtags || '').split(/\s+/).filter(Boolean),
        imageUrl: item.imageUrl,
        contentType: item.contentType,
        objective: item.objective,
        tone: item.tone,
        platform: item.platform,
        status: 'draft',
      });
      setItems((prev) => [data, ...prev]);
      setTotal((prev) => prev + 1);
      showToast('Content duplicated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Duplicate failed', 'error');
    }
  };

  const handleChangePage = (delta) => {
    const next = page + delta;
    if (next < 1 || next > totalPages) return;
    setPage(next);
  };

  const formatDate = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const hasActiveFilters = search || platformFilter !== 'all' || statusFilter !== 'all' || dateFilter;

  const visibleItems = useMemo(() => items, [items]);

  return (
    <section className="space-y-6 relative z-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
            <Search size={18} className="text-violet-600" /> Generated Content History
          </h2>
          <p className="text-sm text-slate-500">
            Manage your generated posts. Search, filter, edit, duplicate or delete saved content.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <button
            onClick={() => setPlatformFilter('all')}
            disabled={platformFilter === 'all'}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              platformFilter === 'all'
                ? 'bg-violet-50 text-violet-700'
                : 'bg-white text-slate-600 border border-app-border hover:bg-slate-50'
            }`}
          >
            All Platforms
          </button>
          {PLATFORMS.map((p) => (
            <button
              key={p}
              onClick={() => { setPlatformFilter(p); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                platformFilter === p
                  ? 'bg-violet-50 text-violet-700'
                  : 'bg-white text-slate-600 border border-app-border hover:bg-slate-50'
              }`}
            >
              {PLATFORM_LABEL[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 sm:p-5 border-t-0">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={16} className="text-slate-400 shrink-0" />
          <span className="text-sm font-semibold text-slate-900">Filters</span>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="ml-auto text-xs text-violet-600 underline hover:text-violet-800"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1.5">Search topic or caption</label>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={handleSearchChange}
                placeholder="Search..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-app-border bg-white text-slate-900 text-sm focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1.5">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="w-full pl-3 pr-3 py-2 rounded-lg border border-app-border bg-white text-slate-900 text-sm focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
            >
              <option value="all">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_CONFIG[s].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1.5">Date</label>
            <select
              value={dateFilter}
              onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
              className="w-full pl-3 pr-3 py-2 rounded-lg border border-app-border bg-white text-slate-900 text-sm focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
            >
              <option value="">Any date</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-rose-600" />
            <span className="text-sm text-rose-700">{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-xs text-violet-600 underline mt-2">
            Dismiss
          </button>
        </div>
      )}

      {/* Empty */}
      {!loading && items.length === 0 && !error && (
        <div className="glass-card p-12 sm:p-16 text-center border-dashed border-2 border-slate-200">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
            <Search size={28} />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            {hasActiveFilters ? 'No matching content' : 'No content history yet'}
          </h3>
          <p className="text-slate-500 max-w-xs mx-auto mb-6">
            {hasActiveFilters
              ? 'Try adjusting your search or filters.'
              : 'Generate content from the Content Generator to build your history.'}
          </p>
          {!hasActiveFilters && (
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('open-pricing'))}
              className="gradient-brand text-white px-6 py-2.5 rounded-lg font-medium transition hover:opacity-95 flex items-center gap-2 mx-auto"
            >
              <Sparkles size={16} /> Generate Content
            </button>
          )}
        </div>
      )}

      {/* List */}
      {!loading && items.length > 0 && (
        <div className="space-y-3">
          {/* Desktop table */}
          <div className="hidden md:block glass-card overflow-hidden">
            <div className="grid grid-cols-12 gap-4 p-4 border-b border-app-border bg-slate-50 text-xs font-medium text-slate-500 uppercase tracking-wider">
              <div className="col-span-5 md:col-span-6">Content</div>
              <div className="col-span-2 md:col-span-3 hidden lg:table-cell">Platform</div>
              <div className="col-span-2 md:col-span-3 hidden lg:table-cell">Status</div>
              <div className="col-span-2 md:col-span-3 hidden lg:table-cell">Date</div>
              <div className="col-span-1">Actions</div>
            </div>
            <div className="divide-y divide-app-border">
              {visibleItems.map((item) => (
                <div
                  key={item._id}
                  className="grid grid-cols-12 gap-4 p-4 items-center hover:bg-slate-50 transition-colors group"
                >
                  <div className="col-span-5 md:col-span-6 min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {item.imageUrl && !/pollinations/i.test(item.imageUrl) && (
                        <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-app-border">
                          <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {item.topic || item.caption?.slice(0, 60) || 'Untitled'}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.hashtags?.length ? item.hashtags.slice(0, 3).join(' ') : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500">
                      Score: {item.engagementScore?.overall ?? '—'}/100
                    </span>
                  </div>
                  <div className="col-span-2 md:col-span-3 hidden lg:table-cell">
                    <span className="text-xs text-slate-600 capitalize truncate">
                      {PLATFORM_LABEL[item.platform] || item.platform}
                    </span>
                  </div>
                  <div className="col-span-2 md:col-span-3 hidden lg:table-cell">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${STATUS_CONFIG[item.status]?.bg || 'bg-slate-100'} ${STATUS_CONFIG[item.status]?.color || 'text-slate-600'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[item.status]?.dot || 'bg-slate-400'}`} />
                      {STATUS_CONFIG[item.status]?.label || item.status}
                    </span>
                  </div>
                  <div className="col-span-2 md:col-span-3 hidden lg:table-cell">
                    <span className="text-xs text-slate-500">{formatDate(item.createdAt)}</span>
                  </div>
                  <div className="col-span-1 flex justify-end gap-1">
                    <button
                      onClick={() => openView(item)}
                      className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-md transition-colors"
                      title="View details"
                    >
                      <Link size={16} />
                    </button>
                    <button
                      onClick={() => openEdit(item)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                      title="Edit"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button
                      onClick={() => openDelete(item)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {visibleItems.map((item) => (
              <div
                key={item._id}
                className="glass-card p-4 hover:shadow-lift transition-shadow"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {item.imageUrl && !/pollinations/i.test(item.imageUrl) && (
                      <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-app-border">
                        <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {item.topic || item.caption?.slice(0, 60) || 'Untitled'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.hashtags?.length ? item.hashtags.slice(0, 3).join(' ') : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); openView(item); }}
                      className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-md transition-colors"
                      title="View"
                    >
                      <Link size={16} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); openEdit(item); }}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                      title="Edit"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); openDelete(item); }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-600 mb-3 line-clamp-2">
                  {item.caption || ''}
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                  <span className={`px-2 py-1 rounded-md text-font-medium ${
                    STATUS_CONFIG[item.status]?.bg
                  } ${
                    STATUS_CONFIG[item.status]?.color
                  }`}>
                    {STATUS_CONFIG[item.status]?.label}
                  </span>
                  <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-600 capitalize">
                    {PLATFORM_LABEL[item.platform] || item.platform}
                  </span>
                </div>
                <span className="text-xs text-slate-500 block">{formatDate(item.createdAt)}</span>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => handleCopy(item.caption || '')}
                    className="flex-1 py-2 rounded-lg border border-app-border bg-white text-sm text-slate-700 font-medium transition hover:bg-slate-50 flex items-center justify-center gap-1.5"
                  >
                    <Copy size={14} /> Caption
                  </button>
                  <button
                    onClick={() => handleCopy(Array.isArray(item.hashtags) ? item.hashtags.join(' ') : String(item.hashtags || ''))}
                    className="flex-1 py-2 rounded-lg border border-app-border bg-white text-sm text-slate-700 font-medium transition hover:bg-slate-50 flex items-center justify-center gap-1.5"
                  >
                    <Share2 size={14} /> Tags
                  </button>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => openEdit(item)}
                    className="flex-1 py-2 rounded-lg bg-violet-50 text-violet-700 text-sm font-medium transition hover:bg-violet-100 flex items-center justify-center gap-1.5"
                  >
                    <Edit3 size={14} /> Edit
                  </button>
                  <button
                    onClick={() => handleDuplicate(item)}
                    className="flex-1 py-2 rounded-lg bg-blue-50 text-blue-700 text-sm font-medium transition hover:bg-blue-100 flex items-center justify-center gap-1.5"
                  >
                    <Copy size={14} /> Duplicate
                  </button>
                </div>
                <button
                  onClick={() => openDelete(item)}
                  className="mt-2 w-full py-2 rounded-lg border border-rose-200 text-rose-600 text-sm font-medium transition hover:bg-rose-50"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between sm:justify-end gap-3 pt-3 border-t border-app-border">
            <div className="text-xs text-slate-500">
              Showing {items.length} of {total} items
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleChangePage(-1)}
                disabled={page === 1 || loading}
                className="px-3 py-1.5 rounded-lg border border-app-border bg-white text-sm text-slate-600 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-slate-50"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <span className="px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-900">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => handleChangePage(1)}
                disabled={page === totalPages || loading}
                className="px-3 py-1.5 rounded-lg border border-app-border bg-white text-sm text-slate-600 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-slate-50"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && items.length === 0 && (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-slate-400" />
        </div>
      )}

      {/* View Details Modal */}
      {viewOpen && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white border border-app-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-lift relative">
            <button
              onClick={() => setViewOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 transition-colors"
            >
              <X size={20} />
            </button>
            <div className="p-6 sm:p-8">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold shrink-0 ${
                    itemPlatformColor(selectedItem.platform)
                  }`}>
                    {selectedItem.platform.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {selectedItem.topic || 'Untitled Content'}
                    </h3>
                    <p className="text-xs text-slate-500 capitalize">
                      {PLATFORM_LABEL[selectedItem.platform] || selectedItem.platform}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleCopy(selectedItem.caption || '')}
                    className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                    title="Copy caption"
                  >
                    <Copy size={16} />
                  </button>
                  <button
                    onClick={() =>
                      handleCopy(
                        Array.isArray(selectedItem.hashtags)
                          ? selectedItem.hashtags.join(' ')
                          : String(selectedItem.hashtags || '')
                      )
                    }
                    className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                    title="Copy hashtags"
                  >
                    <Share2 size={16} />
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Caption</h4>
                  <div className="bg-slate-50 rounded-xl p-4 border border-app-border whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">
                    {selectedItem.caption || '—'}
                  </div>
                </div>

                {selectedItem.hashtags && (Array.isArray(selectedItem.hashtags)
                  ? selectedItem.hashtags.length
                  : String(selectedItem.hashtags).trim().length) > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Hashtags</h4>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(selectedItem.hashtags) ? selectedItem.hashtags : String(selectedItem.hashtags).split(/\s+/).filter(Boolean)).map((tag, i) => (
                        <span key={i} className="px-2 py-1 rounded-md bg-violet-50 text-violet-700 text-xs font-medium border border-violet-100">
                          #{tag.replace(/^#/, '')}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-50 rounded-xl p-3 border border-app-border">
                    <p className="text-xs text-slate-500 mb-1">Platform</p>
                    <p className="text-sm font-medium text-slate-900 capitalize">
                      {PLATFORM_LABEL[selectedItem.platform] || selectedItem.platform}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 border border-app-border">
                    <p className="text-xs text-slate-500 mb-1">Status</p>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${STATUS_CONFIG[selectedItem.status]?.bg} ${STATUS_CONFIG[selectedItem.status]?.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[selectedItem.status]?.dot}`} />
                      {STATUS_CONFIG[selectedItem.status]?.label}
                    </span>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 border border-app-border">
                    <p className="text-xs text-slate-500 mb-1">Created</p>
                    <p className="text-sm font-medium text-slate-900">{formatDate(selectedItem.createdAt)}</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 border border-app-border">
                    <p className="text-xs text-slate-500 mb-1">Engagement Score</p>
                    <p className="text-sm font-medium text-slate-900">
                      {selectedItem.engagementScore?.overall ?? '—'}/100
                    </p>
                  </div>
                </div>

                {selectedItem.imageUrl && !/pollinations/i.test(selectedItem.imageUrl) && (
                  <div className="bg-slate-50 rounded-xl p-3 border border-app-border">
                    <p className="text-xs text-slate-500 mb-2">Generated Image</p>
                    <img
                      src={selectedItem.imageUrl}
                      alt="Generated content image"
                      className="w-full h-48 object-cover rounded-lg border border-app-border"
                    />
                  </div>
                )}

                <div className="pt-4 border-t border-app-border flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setViewOpen(false); openEdit(selectedItem); }}
                      className="gradient-brand text-white px-5 py-2 rounded-lg text-sm font-medium transition hover:opacity-95 flex items-center gap-2"
                    >
                      <Edit3 size={16} /> Edit Content
                    </button>
                    <button
                      onClick={() => { handleDuplicate(selectedItem); setViewOpen(false); }}
                      className="px-5 py-2 rounded-lg border border-app-border bg-white text-slate-700 text-sm font-medium transition hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Copy size={16} /> Duplicate
                    </button>
                  </div>
                  <button
                    onClick={() => { setViewOpen(false); openDelete(selectedItem); }}
                    className="px-5 py-2 rounded-lg border border-rose-200 text-rose-600 text-sm font-medium transition hover:bg-rose-50 flex items-center gap-2"
                  >
                    <Trash2 size={16} /> Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editOpen && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white border border-app-border rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-lift relative">
            <button
              onClick={() => setEditOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 transition-colors"
            >
              <X size={20} />
            </button>
            <div className="p-6 sm:p-8">
              <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Edit3 size={18} className="text-violet-600" /> Edit Content
              </h3>
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">Topic / Title</label>
                  <input
                    type="text"
                    value={editForm.topic}
                    onChange={(e) => setEditForm({ ...editForm, topic: e.target.value })}
                    className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">Caption</label>
                  <textarea
                    rows={4}
                    value={editForm.caption}
                    onChange={(e) => setEditForm({ ...editForm, caption: e.target.value })}
                    className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none resize-none transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">Hashtags (space separated)</label>
                  <input
                    type="text"
                    value={editForm.hashtags}
                    onChange={(e) => setEditForm({ ...editForm, hashtags: e.target.value })}
                    placeholder="#marketing #ai #growth"
                    className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">Platform</label>
                    <select
                      value={editForm.platform}
                      onChange={(e) => setEditForm({ ...editForm, platform: e.target.value })}
                      className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>
                          {PLATFORM_LABEL[p]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">Status</label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                      className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_CONFIG[s].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">Tone</label>
                    <select
                      value={editForm.tone}
                      onChange={(e) => setEditForm({ ...editForm, tone: e.target.value })}
                      className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
                    >
                      <option value="Professional">Professional</option>
                      <option value="Casual">Casual</option>
                      <option value="Funny">Funny</option>
                      <option value="Inspirational">Inspirational</option>
                      <option value="Educational">Educational</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">Objective</label>
                    <select
                      value={editForm.objective}
                      onChange={(e) => setEditForm({ ...editForm, objective: e.target.value })}
                      className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
                    >
                      <option value="engagement">Engagement</option>
                      <option value="awareness">Awareness</option>
                      <option value="leads">Leads</option>
                      <option value="sales">Sales</option>
                      <option value="education">Education</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">Image URL</label>
                  <input
                    type="text"
                    value={editForm.imageUrl}
                    onChange={(e) => setEditForm({ ...editForm, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition"
                  />
                </div>

                {error && (
                  <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                <div className="pt-4 border-t border-app-border flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditOpen(false)}
                    className="flex-1 py-2.5 rounded-lg border border-app-border bg-white text-sm text-slate-600 font-medium transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editing}
                    className="flex-1 py-2.5 rounded-lg gradient-brand text-white text-sm font-medium transition disabled:opacity-70 hover:opacity-95"
                  >
                    {editing ? <Loader2 size={16} className="animate-spin mr-2" /> : ''}Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteOpen && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white border border-app-border rounded-2xl w-full max-w-md p-6 shadow-lift relative">
            <button
              onClick={() => setDeleteOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 transition-colors"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Content</h3>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to delete <span className="font-medium text-slate-900">"{selectedItem.topic || 'this content'}"</span>? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteOpen(false)}
                className="flex-1 py-3 rounded-lg border border-app-border bg-white text-sm text-slate-600 font-medium transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={loading}
                className="flex-1 py-3 rounded-lg bg-rose-600 text-white text-sm font-medium transition hover:bg-rose-700 disabled:opacity-70"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 p-4 rounded-xl shadow-lg border flex items-center gap-3 text-sm animate-bounce ${
          toast.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{toast.message}</span>
        </div>
      )}
    </section>
  );
}

function itemPlatformColor(platform) {
  const map = {
    instagram: 'bg-pink-500',
    linkedin: 'bg-blue-500',
    facebook: 'bg-indigo-500',
  };
  return map[platform] || 'bg-slate-400';
}
