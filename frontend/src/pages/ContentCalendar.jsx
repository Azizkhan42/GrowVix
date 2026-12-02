import { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
  Copy,
  Edit3,
  Loader2,
  Image as ImageIcon,
  LayoutList,
  LayoutGrid,
  BarChart3,
  Filter,
  X,
  Check,
  AlertTriangle,
  CheckCircle2,
  Send,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';

const STATUS_CONFIG = {
  draft: { label: 'Draft', color: 'text-slate-600', bg: 'bg-slate-50', dot: 'bg-slate-400', border: 'border-slate-200' },
  pending_approval: { label: 'Pending Approval', color: 'text-amber-600', bg: 'bg-amber-50', dot: 'bg-amber-400', border: 'border-amber-200' },
  approved: { label: 'Approved', color: 'text-blue-600', bg: 'bg-blue-50', dot: 'bg-blue-400', border: 'border-blue-200' },
  scheduled: { label: 'Scheduled', color: 'text-violet-600', bg: 'bg-violet-50', dot: 'bg-violet-400', border: 'border-violet-200' },
  published: { label: 'Published', color: 'text-emerald-600', bg: 'bg-emerald-50', dot: 'bg-emerald-400', border: 'border-emerald-200' },
  failed: { label: 'Failed', color: 'text-rose-600', bg: 'bg-rose-50', dot: 'bg-rose-400', border: 'border-rose-200' },
  cancelled: { label: 'Cancelled', color: 'text-slate-400', bg: 'bg-slate-100', dot: 'bg-slate-300', border: 'border-slate-300' },
};

const PLATFORMS = ['instagram', 'linkedin', 'facebook'];
const PLATFORM_LABEL = { instagram: 'Instagram', linkedin: 'LinkedIn', facebook: 'Facebook' };
const PLATFORM_ICON_COLOR = { instagram: 'bg-pink-500', linkedin: 'bg-blue-500', facebook: 'bg-indigo-500' };

const VIEWS = ['month', 'week', 'day', 'list'];

function formatDateISO(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDateTimeInput(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function readableDate(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function readableTime(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
  return new Date(d.setDate(diff));
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function isSameDay(a, b) {
  if (!a || !b) return false;
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

export default function ContentCalendar() {
  const [posts, setPosts] = useState([]);
  const [insights, setInsights] = useState(null);
  const [view, setView] = useState('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [platformFilter, setPlatformFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [form, setForm] = useState({
    platform: 'instagram',
    title: '',
    content: '',
    imageUrl: '',
    mediaType: 'image',
    scheduledTime: '',
    status: 'scheduled',
    timezone: 'UTC',
    assignedTo: ''
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchPosts();
    fetchInsights();
  }, []);

  const fetchPosts = async () => {
    try {
      const { data } = await api.get('/social/scheduled');
      const normalized = (data || []).map(p => ({
        ...p,
        scheduledTime: p.scheduledTime ? new Date(p.scheduledTime) : null,
        title: p.title || '',
        content: p.content || '',
        status: p.status || 'scheduled'
      }));
      setPosts(normalized);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchInsights = async () => {
    try {
      const { data } = await api.get('/social/best-time');
      setInsights(data);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredPosts = useMemo(() => {
    return posts.filter(p => {
      if (platformFilter !== 'all' && p.platform !== platformFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      return true;
    });
  }, [posts, platformFilter, statusFilter]);

  const postsByDate = useMemo(() => {
    const map = {};
    filteredPosts.forEach(p => {
      if (!p.scheduledTime) return;
      const key = formatDateISO(p.scheduledTime);
      if (!map[key]) map[key] = [];
      map[key].push(p);
    });
    return map;
  }, [filteredPosts]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/social/scheduled/${editingId}`, {
          platform: form.platform,
          title: form.title,
          content: form.content,
          imageUrl: form.imageUrl,
          mediaType: form.mediaType,
          scheduledTime: form.scheduledTime,
          status: form.status,
          timezone: form.timezone,
          assignedTo: form.assignedTo
        });
        showToast('Post updated');
      } else {
        await api.post('/social/scheduled', {
          platform: form.platform,
          title: form.title,
          content: form.content,
          imageUrl: form.imageUrl,
          mediaType: form.mediaType,
          scheduledTime: form.scheduledTime,
          status: form.status,
          timezone: form.timezone,
          assignedTo: form.assignedTo
        });
        showToast('Post created');
      }
      setShowCreate(false);
      setEditingId(null);
      setForm(defaultForm());
      fetchPosts();
      fetchInsights();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const defaultForm = () => ({
    platform: 'instagram',
    title: '',
    content: '',
    imageUrl: '',
    mediaType: 'image',
    scheduledTime: selectedDate ? formatDateTimeInput(selectedDate) : formatDateTimeInput(new Date()),
    status: 'scheduled',
    timezone: 'UTC',
    assignedTo: ''
  });

  const openCreate = (date) => {
    setSelectedDate(date);
    setEditingId(null);
    setForm(defaultForm());
    setShowCreate(true);
  };

  const openEdit = (post) => {
    setEditingId(post._id);
    setForm({
      platform: post.platform,
      title: post.title || '',
      content: post.content || '',
      imageUrl: post.imageUrl || '',
      mediaType: post.mediaType || 'image',
      scheduledTime: post.scheduledTime ? formatDateTimeInput(post.scheduledTime) : '',
      status: post.status || 'scheduled',
      timezone: post.timezone || 'UTC',
      assignedTo: post.assignedTo || ''
    });
    setShowCreate(true);
  };

  const handleDuplicate = async (post) => {
    try {
      await api.post(`/social/scheduled/${post._id}/duplicate`);
      showToast('Post duplicated');
      fetchPosts();
      fetchInsights();
    } catch (err) {
      showToast(err.response?.data?.message || 'Duplicate failed', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/social/scheduled/${deleteId}`);
      showToast('Post deleted');
      fetchPosts();
      fetchInsights();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  const handleDragStart = (e, post) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ id: post._id, time: post.scheduledTime ? post.scheduledTime.toISOString() : '' }));
  };

  const handleDrop = async (e, targetDate) => {
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      const post = posts.find(p => p._id === data.id);
      if (!post) return;
      const d = new Date(targetDate);
      const h = data.time ? new Date(data.time).getHours() : 10;
      const m = data.time ? new Date(data.time).getMinutes() : 0;
      d.setHours(h, m, 0, 0);
      await api.put(`/social/scheduled/${post._id}`, {
        platform: post.platform,
        title: post.title || '',
        content: post.content || '',
        imageUrl: post.imageUrl || '',
        mediaType: post.mediaType || 'image',
        scheduledTime: d.toISOString(),
        status: post.status === 'published' || post.status === 'failed' || post.status === 'cancelled' ? post.status : 'scheduled',
        timezone: post.timezone || 'UTC',
        assignedTo: post.assignedTo || ''
      });
      showToast('Post moved');
      fetchPosts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Move failed', 'error');
    }
  };

  const handleDragOver = (e) => e.preventDefault();

  const prevMonth = () => setCurrentDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const today = () => setCurrentDate(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = startOfMonth(new Date(year, month, 1));
  const totalDays = daysInMonth(year, month);
  const startOffset = firstDay.getDay();
  const weekStart = startOfWeek(currentDate);

  const stats = useMemo(() => {
    return {
      total: filteredPosts.length,
      published: filteredPosts.filter(p => p.status === 'published').length,
      scheduled: filteredPosts.filter(p => p.status === 'scheduled' || p.status === 'approved').length,
      draft: filteredPosts.filter(p => p.status === 'draft').length,
      pending: filteredPosts.filter(p => p.status === 'pending_approval').length,
      failed: filteredPosts.filter(p => p.status === 'failed').length
    };
  }, [filteredPosts]);

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const monthCells = [];
  for (let i = 0; i < startOffset; i++) monthCells.push(null);
  for (let d = 1; d <= totalDays; d++) monthCells.push(new Date(year, month, d));
  while (monthCells.length % 7 !== 0) monthCells.push(null);

  const renderPostCard = (post, isDragging = false) => {
    const sc = STATUS_CONFIG[post.status] || STATUS_CONFIG.scheduled;
    const pc = PLATFORM_ICON_COLOR[post.platform] || 'bg-slate-400';
    return (
      <div
        key={post._id}
        draggable
        onDragStart={(e) => handleDragStart(e, post)}
        onDragOver={handleDragOver}
        className={`glass-card p-3 mb-2 rounded-xl border ${sc.border} cursor-move relative group ${isDragging ? 'opacity-50' : ''}`}
      >
        <div className="flex justify-between items-start mb-1">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${sc.bg} ${sc.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
            {sc.label}
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); handleDeleteId(post._id); }}
            className="text-slate-300 hover:text-rose-500 p-1"
          >
            <Trash2 size={12} />
          </button>
        </div>
        <div className="mb-1">
          <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold text-white ${pc}`}>
            {PLATFORM_LABEL[post.platform]}
          </span>
        </div>
        <p className="text-sm text-slate-800 mb-1 line-clamp-2">{post.title || post.content.slice(0, 60)}</p>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {post.scheduledTime && <span>{readableTime(post.scheduledTime)}</span>}
          {post.assignedTo && <span>• {post.assignedTo}</span>}
        </div>
        <div className="mt-2 flex gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); openEdit(post); }}
            className="flex-1 px-2 py-1 rounded bg-slate-100 text-xs text-slate-600 hover:bg-slate-200 transition"
          >
            <Edit3 size={12} /> Edit
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleDuplicate(post); }}
            className="flex-1 px-2 py-1 rounded bg-slate-100 text-xs text-slate-600 hover:bg-slate-200 transition"
          >
            <Copy size={12} /> Dup
          </button>
        </div>
      </div>
    );
  };

  const handleDeleteId = (id) => { setDeleteId(id); };

  const monthView = (
    <div className="glass-card p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-2 rounded hover:bg-slate-100 text-slate-600"><ChevronLeft size={18} /></button>
          <h3 className="text-lg font-bold text-slate-900">{currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
          <button onClick={nextMonth} className="p-2 rounded hover:bg-slate-100 text-slate-600"><ChevronRight size={18} /></button>
        </div>
        <button onClick={today} className="text-xs bg-violet-50 text-violet-700 px-2 py-1 rounded hover:bg-violet-100">Today</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 uppercase mb-1">
        {weekDays.map(d => <div key={d}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {monthCells.map((cell, i) => {
          const isToday = cell && isSameDay(cell, new Date());
          const isSelected = cell && selectedDate && isSameDay(cell, selectedDate);
          const dayPosts = cell ? postsByDate[formatDateISO(cell)] || [] : [];
          return (
            <div
              key={i}
              onDrop={(e) => cell && handleDrop(e, cell)}
              onDragOver={handleDragOver}
              className={`aspect-square border rounded-xl p-2 min-h-[90px] flex flex-col gap-1 relative ${
                cell ? (
                  (isToday ? 'border-violet-400 bg-violet-50' : 'border-slate-200 bg-white hover:bg-slate-50') +
                  (isSelected ? ' ring-2 ring-violet-500' : '')
                ) : 'border-dashed border-slate-300 bg-slate-50'
              }`}
            >
              {cell ? (
                <>
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-sm font-medium ${isToday ? 'text-violet-600 font-bold' : 'text-slate-700'}`}>{cell.getDate()}</span>
                    {isToday && <span className="text-[10px] text-violet-500 font-bold">Today</span>}
                  </div>
                  <div className="flex-1 min-h-0 overflow-hidden">
                    {dayPosts.map(p => (
                      <div
                        key={p._id}
                        onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                        className="cursor-pointer"
                      >
                        {renderPostCard(p)}
                      </div>
                    ))}
                    {dayPosts.length === 0 && (
                      <button
                        onClick={() => openCreate(cell)}
                        className="w-full py-1 rounded text-[10px] text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition border border-dashed border-transparent hover:border-slate-300"
                      >
                        <Plus size={10} className="mr-1" /> Add
                      </button>
                    )}
                  </div>
                  {dayPosts.length > 3 && (
                    <button onClick={() => setSelectedDate(cell)} className="text-[10px] text-violet-600 underline mt-0.5">
                      +{dayPosts.length - 3} more
                    </button>
                  )}
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );

  const weekView = (
    <div className="glass-card p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-900">
          {readableDate(weekStart)} – {readableDate(addDays(weekStart, 6))}
        </h3>
        <div className="flex gap-1">
          <button onClick={() => setCurrentDate(addDays(currentDate, -7))} className="p-2 rounded hover:bg-slate-100 text-slate-600"><ChevronLeft size={18} /></button>
          <button onClick={today} className="text-xs bg-violet-50 text-violet-700 px-2 py-1 rounded hover:bg-violet-100">Today</button>
          <button onClick={() => setCurrentDate(addDays(currentDate, 7))} className="p-2 rounded hover:bg-slate-100 text-slate-600"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {[0,1,2,3,4,5,6].map(offset => {
          const d = addDays(weekStart, offset);
          const dayPosts = postsByDate[formatDateISO(d)] || [];
          const isToday = isSameDay(d, new Date());
          const isSelected = selectedDate && isSameDay(d, selectedDate);
          return (
            <div
              key={offset}
              onDrop={(e) => handleDrop(e, d)}
              onDragOver={handleDragOver}
              className={`border rounded-xl p-2 min-h-[120px] flex flex-col gap-1 relative ${isToday ? 'border-violet-400 bg-violet-50' : 'border-slate-200 bg-white'} ${isSelected ? 'ring-2 ring-violet-500' : ''}`}
            >
              <div className="flex justify-between items-center mb-1">
                <span className={`text-sm font-medium ${isToday ? 'text-violet-600' : 'text-slate-700'}`}>{weekDays[offset]}</span>
                <span className="text-[10px] text-slate-500">{d.getDate()}</span>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                {dayPosts.map(p => (
                  <div key={p._id} onClick={(e) => { e.stopPropagation(); openEdit(p); }} className="cursor-pointer">
                    {renderPostCard(p)}
                  </div>
                ))}
                {dayPosts.length === 0 && (
                  <button onClick={() => openCreate(d)} className="w-full py-1 rounded text-[10px] text-slate-400 hover:bg-slate-100 border border-dashed border-transparent hover:border-slate-300">
                    <Plus size={10} className="mr-1" /> Add
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const dayView = (
    <div className="glass-card p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-900">{readableDate(selectedDate || currentDate)}</h3>
        <div className="flex gap-1">
          <button onClick={() => setCurrentDate(addDays(currentDate, -1))} className="p-2 rounded hover:bg-slate-100 text-slate-600"><ChevronLeft size={18} /></button>
          <button onClick={today} className="text-xs bg-violet-50 text-violet-700 px-2 py-1 rounded hover:bg-violet-100">Today</button>
          <button onClick={() => setCurrentDate(addDays(currentDate, 1))} className="p-2 rounded hover:bg-slate-100 text-slate-600"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="space-y-2">
        {filteredPosts.filter(p => p.scheduledTime && isSameDay(p.scheduledTime, selectedDate || currentDate))
          .sort((a, b) => (a.scheduledTime || 0) - (b.scheduledTime || 0))
          .map(p => (
            <div key={p._id} onClick={(e) => { e.stopPropagation(); openEdit(p); }} className="cursor-pointer">
              {renderPostCard(p)}
            </div>
          ))}
        {filteredPosts.filter(p => p.scheduledTime && isSameDay(p.scheduledTime, selectedDate || currentDate)).length === 0 && (
          <div className="text-center py-8 text-slate-500">
            <Calendar size={32} className="mx-auto mb-2 opacity-30" />
            <p>No posts scheduled for this day.</p>
            <button onClick={() => openCreate(selectedDate || currentDate)} className="mt-3 gradient-brand text-white px-4 py-2 rounded-lg font-medium hover:opacity-95 flex items-center gap-2 mx-auto">
              <Plus size={14} /> Create Post
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const listView = (
    <div className="glass-card p-4 sm:p-6 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
              <th className="p-3">Date / Time</th>
              <th className="p-3">Platform</th>
              <th className="p-3">Title / Content</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredPosts.sort((a, b) => (a.scheduledTime || 0) - (b.scheduledTime || 0)).map(p => (
              <tr key={p._id} className="hover:bg-slate-50 transition">
                <td className="p-3 text-sm text-slate-700">
                  {p.scheduledTime ? <div><div className="font-medium">{readableDate(p.scheduledTime)}</div><div className="text-xs text-slate-500">{readableTime(p.scheduledTime)}</div></div> : '—'}
                </td>
                <td className="p-3">
                  <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold text-white ${PLATFORM_ICON_COLOR[p.platform]}`}>
                    {PLATFORM_LABEL[p.platform]}
                  </span>
                </td>
                <td className="p-3 text-sm text-slate-700">
                  <div className="font-medium">{p.title || 'Untitled'}</div>
                  <div className="text-xs text-slate-500 line-clamp-1">{p.content}</div>
                </td>
                <td className="p-3">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${STATUS_CONFIG[p.status]?.bg} ${STATUS_CONFIG[p.status]?.color}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[p.status]?.dot}`} />
                    {STATUS_CONFIG[p.status]?.label}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex gap-1">
                    <button onClick={(e) => { e.stopPropagation(); openEdit(p); }} className="px-2 py-1 rounded bg-slate-100 text-xs text-slate-600 hover:bg-slate-200">Edit</button>
                    <button onClick={(e) => { e.stopPropagation(); handleDuplicate(p); }} className="px-2 py-1 rounded bg-slate-100 text-xs text-slate-600 hover:bg-slate-200">Dup</button>
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteId(p._id); }} className="px-2 py-1 rounded bg-rose-50 text-rose-600 text-xs hover:bg-rose-100">Del</button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredPosts.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">No scheduled posts.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const analytics = (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div className="glass-card p-4 text-center">
        <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        <p className="text-xs text-slate-500 mt-1">Total Posts</p>
      </div>
      <div className="glass-card p-4 text-center">
        <p className="text-2xl font-bold text-emerald-600">{stats.published}</p>
        <p className="text-xs text-slate-500 mt-1">Published</p>
      </div>
      <div className="glass-card p-4 text-center">
        <p className="text-2xl font-bold text-violet-600">{stats.scheduled}</p>
        <p className="text-xs text-slate-500 mt-1">Scheduled</p>
      </div>
      <div className="glass-card p-4 text-center">
        <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
        <p className="text-xs text-slate-500 mt-1">Pending Approval</p>
      </div>
    </div>
  );

  const createModal = (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white border border-app-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-lift relative">
        <button onClick={() => setShowCreate(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-900"><X size={20} /></button>
        <div className="p-6 sm:p-8">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Clock size={18} className="text-violet-600" /> {editingId ? 'Edit Scheduled Post' : 'Create Calendar Post'}
          </h3>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Platform</label>
                <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition">
                  {PLATFORMS.map(p => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition">
                  {['draft','pending_approval','approved','scheduled'].map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Title / Topic</label>
              <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Product launch announcement" className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Caption</label>
              <textarea rows={3} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Write your post caption..." className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none resize-none transition" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Image URL</label>
                <input type="text" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Media Type</label>
                <select value={form.mediaType} onChange={(e) => setForm({ ...form, mediaType: e.target.value })} className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition">
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                  <option value="text">Text only</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Date & Time</label>
                <input type="datetime-local" value={form.scheduledTime} onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })} className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Timezone</label>
                <select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition">
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern (ET)</option>
                  <option value="America/Chicago">Central (CT)</option>
                  <option value="America/Denver">Mountain (MT)</option>
                  <option value="America/Los_Angeles">Pacific (PT)</option>
                  <option value="Europe/London">London (GMT)</option>
                  <option value="Asia/Kolkata">India (IST)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Assigned To (optional)</label>
              <input type="text" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} placeholder="Team member name" className="w-full bg-white border border-app-border rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition" />
            </div>
            <div className="pt-4 border-t border-app-border flex gap-3">
              <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 rounded-lg border border-app-border bg-white text-sm text-slate-600 font-medium transition hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-lg gradient-brand text-white text-sm font-medium transition disabled:opacity-70 hover:opacity-95 flex items-center justify-center gap-2">
                {saving ? <Loader2 size={16} className="animate-spin mr-2" /> : ''} {editingId ? 'Update Post' : 'Create Post'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );

  const deleteModal = (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6">
        <div className="bg-white border border-app-border rounded-2xl w-full max-w-md p-6 shadow-lift">
        <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Scheduled Post</h3>
        <p className="text-sm text-slate-600 mb-6">Are you sure you want to remove this post from the calendar?</p>
        <div className="flex gap-3">
          <button onClick={() => setDeleteId(null)} className="flex-1 py-3 rounded-lg border border-app-border bg-white text-sm text-slate-600 font-medium transition hover:bg-slate-50">Cancel</button>
          <button onClick={handleDelete} disabled={deleting} className="flex-1 py-3 rounded-lg bg-rose-600 text-white text-sm font-medium transition hover:bg-rose-700 disabled:opacity-70">
            {deleting ? <Loader2 size={16} className="animate-spin mr-2" /> : ''}Delete
          </button>
        </div>
      </div>
    </div>
  );

  const currentView = view === 'month' ? monthView : view === 'week' ? weekView : view === 'day' ? dayView : listView;

  return (
    <div className="space-y-6 relative z-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1 flex items-center gap-3">
            <Calendar className="text-violet-600" /> Content Calendar
          </h1>
          <p className="text-slate-500">Plan, schedule, and manage your social media posts across platforms.</p>
        </div>
        <button
          onClick={() => openCreate(null)}
          className="gradient-brand text-white px-6 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2 justify-center sm:w-auto w-full hover:opacity-95 shadow-md"
        >
          <Plus size={18} /> Create Post
        </button>
      </div>

      {analytics}

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="flex gap-1 border border-app-border rounded-lg bg-white p-1">
          {VIEWS.map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                view === v
                  ? 'bg-violet-50 text-violet-700 shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>

        <div className="flex gap-2 ml-auto">
          <div className="relative">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="pl-8 pr-3 py-2 rounded-lg border border-app-border bg-white text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition text-sm">
              <option value="all">All Platforms</option>
              {PLATFORMS.map(p => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
            </select>
          </div>
          <div className="relative">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="pl-3 pr-3 py-2 rounded-lg border border-app-border bg-white text-slate-900 focus:ring-2 focus:ring-violet-200 focus:border-violet-300 outline-none transition text-sm">
              <option value="all">All Statuses</option>
              {Object.entries(STATUS_CONFIG).map(([key, cfg]) => <option key={key} value={key}>{cfg.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {currentView}

      {/* Smart Scheduling Insights */}
      {insights && (
        <div className="glass-card p-5 sm:p-6 border-t-2 border-t-amber-400">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 size={18} className="text-amber-600" /> Smart Scheduling Recommendations
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            {insights.historical ? 'Based on your historical posting activity.' : 'General recommendations — connect more content history for personalized insights.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {insights.suggestions.map((s, i) => (
              <div key={i} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold text-white ${PLATFORM_ICON_COLOR[s.platform]}`}>
                  {PLATFORM_LABEL[s.platform]}
                </span>
                <p className="text-sm font-medium text-slate-900 mt-2">{s.recommendedDay}, {s.recommendedTime}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{s.reasoning}</p>
                <span className={`mt-2 inline-block px-2 py-0.5 rounded text-[10px] font-medium ${s.personalized ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {s.personalized ? 'Data-driven' : 'General'}
                </span>
              </div>
            ))}
          </div>
          <button onClick={fetchInsights} className="mt-3 text-xs text-violet-600 underline hover:text-violet-800 flex items-center gap-1">
            <RefreshCw size={12} /> Refresh insights
          </button>
        </div>
      )}

      {showCreate && createModal}
      {deleteId && deleteModal}

      {toast && (
        <div className={`fixed bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 p-4 rounded-xl shadow-lg border flex items-center gap-3 text-sm animate-bounce ${
          toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {toast.type === 'error' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
