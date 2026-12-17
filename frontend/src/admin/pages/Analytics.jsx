import { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Users,
  CreditCard,
  Search,
  Filter,
  Download,
} from 'lucide-react';
import adminApi from '../services/api';
import { Toast } from '../components/Toast';

const ACCENTS = {
  violet: { chip: 'bg-violet-50 text-violet-600', bar: 'bg-violet-500' },
  blue: { chip: 'bg-blue-50 text-blue-600', bar: 'bg-blue-500' },
  green: { chip: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500' },
  orange: { chip: 'bg-orange-50 text-orange-600', bar: 'bg-orange-500' },
};

function StatCard({ label, value, icon, accent = 'violet', hint }) {
  const tone = ACCENTS[accent] || ACCENTS.violet;
  const Icon = icon;
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.chip}`}>
          <Icon size={20} />
        </span>
      </div>
      {hint && <p className="mt-3 text-xs text-slate-400">{hint}</p>}
    </article>
  );
}

export default function AdminAnalytics() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadAnalytics();
  }, [range]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const { data: resData } = await adminApi.get('/admin/analytics', { params: { range } });
      setData(resData);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load analytics' });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      await adminApi.get('/admin/analytics/export', { params: { type: 'summary', range } });
      setToast({ type: 'success', message: 'Report exported' });
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to export report' });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="h-8 w-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Analytics & Reports</h1>
          <p className="text-slate-500">Platform analytics and data exports</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="1y">This Year</option>
          </select>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {data && (
        <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Users" value={data.stats.totalUsers} icon={Users} accent="blue" hint="Registered users" />
          <StatCard label="New Users" value={data.stats.newUsers} icon={TrendingUp} accent="green" hint={`New in last ${range}`} />
          <StatCard label="Active Users" value={data.stats.activeUsers} icon={Users} accent="violet" hint="Non-suspended accounts" />
          <StatCard label="Total Revenue" value={`Rs. ${data.stats.totalRevenue.toLocaleString()}`} icon={CreditCard} accent="orange" hint="Active paid subscriptions" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">Revenue by Plan</h2>
            <div className="space-y-3">
              {(data.charts.revenueByPlan || []).map((item) => (
                <div key={item._id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 capitalize">{item._id}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900">Rs. {item.total?.toLocaleString() ?? '0'}</span>
                    <span className="text-xs text-slate-400">({item.count} subs)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">AI Usage This Month</h2>
            <div className="space-y-3">
              {(data.charts.aiUsageByMonth || []).map((item) => (
                <div key={item._id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Month {item._id}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Content: {item.content}</span>
                    <span className="text-xs text-slate-400">Images: {item.images}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Platform Summary</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Total Subscriptions</span>
                <span className="font-medium text-slate-900">{data.stats.totalSubscriptions}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Active Subscriptions</span>
                <span className="font-medium text-slate-900">{data.stats.activeSubscriptions}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Total Content</span>
                <span className="font-medium text-slate-900">{data.stats.totalContent}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Published Posts</span>
                <span className="font-medium text-slate-900">{data.stats.totalPublished}</span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Business Profiles</span>
                <span className="font-medium text-slate-900">{data.stats.totalBusinessProfiles}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Scheduled Posts</span>
                <span className="font-medium text-slate-900">{data.stats.totalScheduledPosts}</span>
              </div>
            </div>
          </div>
        </div>
        </>
      )}

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
