import { useState, useEffect, useRef } from "react";
import {
  Bell,
  Check,
  Trash2,
  Clock,
  Users,
  Lightbulb,
  Send,
  Calendar,
  Lock,
  AlertCircle,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { useNotifications } from "../context/NotificationContext";
import { useNavigate, Link } from "react-router-dom";

const TYPE_CONFIG = {
  content_generation_success: {
    icon: Lightbulb,
    label: "Content Generation",
    color: "text-violet-600",
    bg: "bg-violet-50",
  },
  content_generation_failed: {
    icon: AlertCircle,
    label: "Content Generation",
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  competitor_analysis_success: {
    icon: Users,
    label: "Competitor Analysis",
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  competitor_analysis_failed: {
    icon: AlertCircle,
    label: "Competitor Analysis",
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  social_connected: {
    icon: CheckCircle,
    label: "Social Media",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  social_disconnected: {
    icon: AlertCircle,
    label: "Social Media",
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  publish_success: {
    icon: Send,
    label: "Social Media",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  publish_failed: {
    icon: AlertCircle,
    label: "Social Media",
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  content_scheduled: {
    icon: Calendar,
    label: "Content Calendar",
    color: "text-cyan-600",
    bg: "bg-cyan-50",
  },
  content_published: {
    icon: CheckCircle,
    label: "Content Calendar",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  publish_reminder: {
    icon: Clock,
    label: "Content Calendar",
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  ai_insights_available: {
    icon: Lightbulb,
    label: "AI Insights",
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  marketing_plan_generated: {
    icon: Lightbulb,
    label: "AI Insights",
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  password_changed: {
    icon: Lock,
    label: "Account & Security",
    color: "text-indigo-600",
    bg: "bg-indigo-50",
  },
  account_activity: {
    icon: Lock,
    label: "Account & Security",
    color: "text-indigo-600",
    bg: "bg-indigo-50",
  },
};

export default function NotificationDropdown({ isOpen, onClose, onToggle }) {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearError,
  } = useNotifications();

  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const dropdownRef = useRef(null);

  const open = isOpen !== undefined ? isOpen : Boolean(anchorEl);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        !e.target.closest("#notification-bell")
      ) {
        setAnchorEl(null);
        onClose?.();
      }
    };

    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setAnchorEl(null);
        onClose?.();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  // Handle notification click
  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      markAsRead(notification._id).catch(() => {});
    }

    if (notification.link) {
      navigate(notification.link);
    }

    setAnchorEl(null);
    onClose?.();
  };

  // Format notification time
  const timeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString();
  };

  return (
    <>
      {/* Notification Bell */}
      <button
        onClick={(e) => {
          e.stopPropagation();

          if (isOpen === undefined) {
            setAnchorEl(
              open ? null : document.getElementById("notification-bell"),
            );
            return;
          }

          // Controlled mode: ask the parent to toggle the dropdown.
          onToggle?.();
        }}
        id="notification-bell"
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        className="relative rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span
            className={`absolute right-1 top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
              unreadCount > 9 ? "bg-rose-600" : "bg-violet-500"
            }`}
          />
        )}
      </button>

      {/* Notification Dropdown */}
      {open && (
        <div
          ref={dropdownRef}
          className="animate-rise absolute right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 mt-2 w-[260px] sm:w-80 max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl border border-app-border bg-white p-1 shadow-lift z-40"
          role="menu"
          aria-label="Notifications dropdown"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-app-border">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Notifications
              </h3>

              <p className="text-xs text-slate-500">{unreadCount} unread</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => markAllAsRead().catch(() => {})}
                disabled={unreadCount === 0 || loading}
                className="text-xs text-violet-600 hover:text-violet-800 disabled:text-slate-400 underline"
              >
                Mark all as read
              </button>

              <Link
                to="/notifications"
                onClick={() => {
                  setAnchorEl(null);
                  onClose?.();
                }}
                className="text-xs text-slate-500 hover:text-slate-900 underline"
              >
                View all
              </Link>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="px-4 py-4 text-center">
              <Loader2
                size={16}
                className="animate-spin text-slate-400 mx-auto"
              />
            </div>
          )}

          {/* Empty State */}
          {!loading && notifications.length === 0 && (
            <div className="px-4 py-8 text-center">
              <Bell size={32} className="mx-auto mb-3 text-slate-300" />

              <p className="text-sm text-slate-500">No notifications yet</p>

              <p className="text-xs text-slate-400 mt-0.5">
                Generate content or connect accounts to receive notifications.
              </p>
            </div>
          )}

          {/* Notifications List */}
          {!loading && notifications.length > 0 && (
            <div className="divide-y divide-app-border" role="menu">
              {notifications.map((notification) => {
                // Resolve dynamic icon safely
                const notificationConfig =
                  TYPE_CONFIG[notification.type] ||
                  TYPE_CONFIG.account_activity;

                const Icon = notificationConfig.icon || Lock;

                return (
                  <button
                    key={notification._id}
                    onClick={() => handleNotificationClick(notification)}
                    role="menuitem"
                    className={`flex items-start gap-3 px-4 py-3 transition-colors w-full text-left ${
                      notification.isRead
                        ? "bg-slate-50/50 hover:bg-slate-100"
                        : "bg-violet-50/50 hover:bg-violet-100 border-l-2 border-l-violet-400"
                    }`}
                  >
                    {/* Notification Icon */}
                    <div
                      className={`flex shrink-0 items-center justify-center rounded-md p-1.5 ${
                        notificationConfig.bg || "bg-slate-100"
                      } ${notificationConfig.color || "text-slate-600"}`}
                    >
                      <Icon size={14} />
                    </div>

                    {/* Notification Content */}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-900 leading-tight">
                        {notification.title}
                      </p>

                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {notification.message}
                      </p>

                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] text-slate-400">
                          {timeAgo(notification.createdAt)}
                        </span>

                        {!notification.isRead && (
                          <span className="flex h-2 w-2 items-center justify-center rounded-full bg-violet-500" />
                        )}
                      </div>
                    </div>

                    {/* Notification Actions */}
                    <div className="flex shrink-0 items-center gap-2 ml-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notification._id).catch(() => {});
                        }}
                        className="p-1 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-md transition-colors"
                        title="Mark as read"
                        aria-label="Mark notification as read"
                      >
                        <Check
                          size={12}
                          fill={notification.isRead ? "currentColor" : "none"}
                          stroke="currentColor"
                          strokeWidth="2"
                          className={
                            notification.isRead ? "text-violet-600" : ""
                          }
                        />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(notification._id).catch(() => {});
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                        title="Delete"
                        aria-label="Delete notification"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="px-4 py-3 border-t border-app-border">
              <p className="text-xs text-rose-600">{error}</p>

              <button
                onClick={clearError}
                className="text-xs text-violet-600 underline mt-1"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
