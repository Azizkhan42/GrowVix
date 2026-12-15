import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Shield,
  CreditCard,
  Briefcase,
  BarChart3,
  TrendingUp,
  Layers,
  FileText,
  ListChecks,
  Send,
  Bell,
  Activity,
  Clock,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import adminApi from '../services/api';

const ACCENTS = {
  violet: { chip: 'bg-violet-50 text-violet-600', bar: 'bg-violet-500' },
  blue: { chip: 'bg-blue-50 text-blue-600', bar: 'bg-blue-500' },
  green: { chip: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500' },
  orange: { chip: 'bg-orange-50 text-orange-600', bar: 'bg-orange-500' },
  rose: { chip: 'bg-rose-50 text-rose-600', bar: 'bg-rose-500' },
};

function StatCard({ label, value, icon: Icon, accent = 'violet', hint, trend }) {
  const tone = ACCENTS[accent] || ACCENTS.violet;
  const showTrend = typeof trend === 'string' && trend.trim().length > 0;
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
        </div>
        {Icon && (
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.chip}`}>
            <Icon size={20} />
          </span>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        {showTrend ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">
            {trend}
          </span>
        ) : (
          <span className="h-6" aria-hidden="true" />
        )}
        {hint && <span className="truncate text-xs text-slate-400">{hint}</span>}
      </div>
    </article>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [recent, setRecent] = useState(null);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, healthRes] = await Promise.all([
          adminApi.get('/admin/dashboard'),
          adminApi.get('/admin/health'),
        ]);
        setStats(statsRes.data.stats);
        setCharts(statsRes.data.charts);
        setRecent(statsRes.data.recent);
        setHealth(healthRes.data.services);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="h-8 w-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <AlertCircle size={48} className="mx-auto text-rose-500 mb-4" />
        <h3 className="text-lg font-semibold text-slate-900 mb-2">Unable to load dashboard</h3>
        <p className="text-slate-500 max-w-md mx-auto">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1">Admin Dashboard</h1>
        <p className="text-slate-500">Platform overview and system health</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={stats?.totalUsers ?? 0} icon={Users} accent="blue" hint="Registered users" />
        <StatCard label="Active Users" value={stats?.activeUsers ?? 0} icon={CheckCircle2} accent="green" hint="Non-suspended accounts" />
        <StatCard label="Suspended Users" value={stats?.suspendedUsers ?? 0} icon={AlertCircle} accent="rose" hint="Disabled accounts" />
        <StatCard label="Total Subscriptions" value={stats?.totalSubscriptions ?? 0} icon={CreditCard} accent="violet" hint="All plans" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Business Profiles" value={stats?.totalBusinessProfiles ?? 0} icon={Layers} accent="orange" hint="Created businesses" />
        <StatCard label="AI Content" value={stats?.totalAiContentGenerations ?? 0} icon={BarChart3} accent="violet" hint="Monthly generations" />
        <StatCard label="AI Images" value={stats?.totalAiImageGenerations ?? 0} icon={ImageIcon} accent="blue" hint="Monthly generations" />
        <StatCard label="Scheduled Posts" value={stats?.totalScheduledPosts ?? 0} icon={Send} accent="green" hint="Pending & scheduled" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <LayoutDashboard size={16} /> System Health
          </h2>
          <div className="space-y-3">
            {(health?.services || []).map((service) => (
              <div key={service.service} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                <div>
                  <p className="text-sm font-medium text-slate-900">{service.service}</p>
                  <p className="text-xs text-slate-500">{service.message}</p>
                </div>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  service.status === 'operational' || service.status === 'configured'
                    ? 'bg-emerald-50 text-emerald-700'
                    : service.status === 'not_configured'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
                }`}>
                  {service.status.replace(/_/g, ' ')}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Activity size={16} /> Monthly Revenue
          </h2>
          <div className="space-y-4">
            {(charts?.monthlyRevenue || []).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{item.month}</span>
                <span className="font-medium text-slate-900">Rs. {item.revenue?.toLocaleString() ?? '0'}</span>
              </div>
            ))}
            {!charts?.monthlyRevenue?.length && <p className="text-xs text-slate-400 text-center py-4">No revenue data</p>}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Recent Users</h2>
          <div className="space-y-3">
            {(recent?.users || []).map((user) => (
              <div key={user._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-medium text-slate-600">
                    {user.name?.charAt(0) || 'U'}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{user.name}</p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                  </div>
                </div>
                <span className={`text-xs font-semibold capitalize px-2 py-0.5 rounded-full ${
                  user.role === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-600'
                }`}>{user.role}</span>
              </div>
            ))}
            {!recent?.users?.length && <p className="text-xs text-slate-400 text-center py-4">No users</p>}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Recent Subscriptions</h2>
          <div className="space-y-3">
            {(recent?.subscriptions || []).map((sub) => (
              <div key={sub._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{sub.userId?.name || 'Unknown'}</p>
                  <p className="text-xs text-slate-500 truncate">{sub.planName || sub.planId}</p>
                </div>
                <span className={`text-xs font-semibold capitalize px-2 py-0.5 rounded-full ${
                  sub.status === 'active' ? 'bg-emerald-50 text-emerald-700' :
                  sub.status === 'pending' ? 'bg-amber-50 text-amber-700' :
                  'bg-rose-50 text-rose-700'
                }`}>{sub.status}</span>
              </div>
            ))}
            {!recent?.subscriptions?.length && <p className="text-xs text-slate-400 text-center py-4">No subscriptions</p>}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Recent System Events</h2>
          <div className="space-y-3">
            {(recent?.systemEvents || []).map((event) => (
              <div key={event._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{event.action}</p>
                  <p className="text-xs text-slate-500 truncate">{event.adminId?.name || 'System'}</p>
                </div>
                <span className="text-xs text-slate-400">{new Date(event.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
            {!recent?.systemEvents?.length && <p className="text-xs text-slate-400 text-center py-4">No events</p>}
          </div>
        </section>
      </div>
    </div>
  );
}

function ImageIcon({ size = 20 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}
