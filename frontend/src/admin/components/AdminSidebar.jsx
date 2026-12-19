import { Link, useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Users,
  Shield,
  CreditCard,
  Briefcase,
  BarChart3,
  Settings as SettingsIcon,
  Activity,
  ListChecks,
  Crown,
  Send,
  X,
  FileText,
  Bell,
  Layers,
  TrendingUp,
} from 'lucide-react';
import Logo from '../../components/Logo';

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Users', path: '/admin/users', icon: Users },
  { name: 'Roles & Permissions', path: '/admin/roles', icon: Shield },
  { name: 'Subscriptions', path: '/admin/subscriptions', icon: CreditCard },
  { name: 'Payments', path: '/admin/payments', icon: FileText },
  { name: 'Payment Settings', path: '/admin/payment-settings', icon: SettingsIcon },
  { name: 'Plans & Pricing', path: '/admin/plans', icon: Briefcase },
  { name: 'AI Usage', path: '/admin/ai-usage', icon: TrendingUp },
  { name: 'Business Profiles', path: '/admin/businesses', icon: Layers },
  { name: 'Competitor Analysis', path: '/admin/competitors', icon: FileText },
  { name: 'Content Management', path: '/admin/content', icon: ListChecks },
  { name: 'Social Integrations', path: '/admin/social-accounts', icon: Send },
  { name: 'Notifications', path: '/admin/notifications', icon: Bell },
  { name: 'Support & Feedback', path: '/admin/support', icon: Activity },
  { name: 'Analytics & Reports', path: '/admin/analytics', icon: BarChart3 },
  { name: 'System Settings', path: '/admin/settings', icon: SettingsIcon },
  { name: 'Audit Logs', path: '/admin/audit-logs', icon: Activity },
];

function isItemActive(pathname, path) {
  if (pathname === path) return true;
  if (path === '/admin/dashboard') return false;
  return pathname.startsWith(`${path}/`);
}

export default function AdminSidebar({ open, onClose }) {
  const location = useLocation();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    onCloseRef.current?.();
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-5">
          <Link
            to="/admin/dashboard"
            className="min-w-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            <Logo size={32} />
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Navigation
          </p>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = isItemActive(location.pathname, item.path);
              const Icon = item.icon;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-violet-50 text-violet-700'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    size={18}
                    className={`shrink-0 transition-colors ${
                      active ? 'text-violet-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="shrink-0 border-t border-slate-200 p-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-violet-50 border border-violet-100">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-violet-700">
              <Shield size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">System Administrator</p>
              <p className="text-xs text-slate-500">Admin Panel Access</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
