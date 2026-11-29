import { useState, useEffect } from 'react';
import {
  Bell,
  Trash2,
  Check,
  ChevronRight,
  X,
  Loader2,
  LayoutDashboard,
  Users,
  Lightbulb,
  PenTool,
  CalendarDays,
  Send,
  BarChart3,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/useAuth';
import { useNavigate, Link } from 'react-router-dom';

const TYPE_CONFIG = {
  content_generation_success: { icon: Lightbulb, label: 'Content Generation', color: 'text-violet-600', bg: 'bg-violet-50', path: '/content-generator' },
  content_generation_failed: { icon: AlertCircle, label: 'Content Generation', color: 'text-rose-600', bg: 'bg-rose-50', path: '/content-generator' },
  competitor_analysis_success: { icon: Users, label: 'Competitor Analysis', color: 'text-blue-600', bg: 'bg-blue-50', path: '/competitors' },
  competitor_analysis_failed: { icon: AlertCircle, label: 'Competitor Analysis', color: 'text-rose-600', bg: 'bg-rose-50', path: '/competitors' },
  social_connected: { icon: CheckCircle, label: 'Social Media', color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/settings' },
  social_disconnected: { icon: AlertCircle, label: 'Social Media', color: 'text-rose-600', bg: 'bg-rose-50', path: '/settings' },
  publish_success: { icon: Send, label: 'Social Media', color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/scheduler' },
  publish_failed: { icon: AlertCircle, label: 'Social Media', color: 'text-rose-600', bg: 'bg-rose-50', path: '/scheduler' },
  content_scheduled: { icon: CalendarDays, label: 'Content Calendar', color: 'text-cyan-600', bg: 'bg-cyan-50', path: '/content-calendar' },
  content_published: { icon: CheckCircle, label: 'Content Calendar', color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/scheduler' },
  publish_reminder: { icon: Send, label: 'Content Calendar', color: 'text-amber-600', bg: 'bg-amber-50', path: '/content-calendar' },
  ai_insights_available: { icon: Lightbulb, label: 'AI Insights', color: 'text-amber-600', bg: 'bg-amber-50', path: '/insights' },
  marketing_plan_generated: { icon: Lightbulb, label: 'AI Insights', color: 'text-amber-600', bg: 'bg-amber-50', path: '/insights' },
  password_changed: { icon: Lock, label: 'Account & Security', color: 'text-indigo-600', bg: 'bg-indigo-50', path: '/settings' },
  account_activity: { icon: Lock, label: 'Account & Security', color: 'text-indigo-600', bg: 'bg-indigo-50', path: '/settings' },
};

export default function Notifications() {
  const { notifications, loading, error, markAsRead, markAllAsRead, deleteNotification, clearError } = useNotifications();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectAllChecked, setSelectAllChecked] = useState(false);

  useEffect(() => {
    // Notifications are fetched by the provider on mount
  }, []);

  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      markAsRead(notification._id).catch(() => {});
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const allRead = notifications.every(n => n.isRead);
  const hasUnread = notifications.some(n => !n.isRead);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1 flex items-center gap-3">
            <Bell size={20} className="text-violet-600" /> Notifications
          </h1>
          <p className="text-slate-500">
            Manage your activity notifications. Mark items as read or delete them.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasUnread && (
            <button
              onClick={() => { markAllAsRead().catch(() => {}); }}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-violet-50 text-violet-600 px-3 py-2 text-sm font-medium transition hover:bg-violet-100 disabled:opacity-50"
            >
              <Check size={14} /> Mark all as read
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-slate-400" />
        </div>
      )}

      {!loading && notifications.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Bell size={48} className="mx-auto mb-4 text-slate-300" />
          <h2 className="text-lg font-semibold text-slate-900 mb-2">No notifications yet</h2>
          <p className="text-slate-500 max-w-md">
            Generate content, connect social accounts, or analyze competitors to receive notifications here.
          </p>
        </div>
      )}

      {!loading && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const config = TYPE_CONFIG[notification.type] || TYPE_CONFIG.account_activity;
            return (
              <div
                key={notification._id}
                className={`group flex items-start gap-3 rounded-xl border p-4 transition-colors ${
                  notification.isRead
                    ? 'bg-slate-50 border-app-border'
                    : 'bg-violet-50 border-l-2 border-l-violet-400'
                }`}
              >
                <div className={`flex shrink-0 items-center justify-center rounded-md p-1.5 ${config.bg} ${config.color} mt-0.5`}>
                  <config.icon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-semibold text-slate-900">{notification.title}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                      notification.isRead ? 'bg-slate-200 text-slate-500' : 'bg-violet-100 text-violet-600'
                    }`}>
                      {notification.isRead ? 'Read' : 'Unread'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-2">{notification.message}</p>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{new Date(notification.createdAt).toLocaleString()}</span>
                    <div className="flex items-center gap-2">
                      {!notification.isRead && (
                        <button
                          onClick={() => { markAsRead(notification._id).catch(() => {}); }}
                          className="p-1 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-md transition-colors"
                          title="Mark as read"
                        >
                          <Check size={12} fill="none" stroke="currentColor" strokeWidth="2" />
                        </button>
                      )}
                      <button
                        onClick={() => { deleteNotification(notification._id).catch(() => {}); }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                      <Link
                        to={config.path}
                        className="p-1 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-md transition-colors"
                        title="View"
                      >
                        <ChevronRight size={12} />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-rose-600" />
            <span className="text-sm text-rose-700">{error}</span>
          </div>
          <button
            onClick={clearError}
            className="text-xs text-violet-600 underline mt-2"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
