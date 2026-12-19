import { useState, useEffect } from 'react';
import {
  Clock,
  RefreshCw,
  Crown,
  BarChart3,
  Users,
  Phone,
  Send,
  Building,
  AlertCircle,
  CheckCircle2,
  LogOut,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { PLANS, getPlan, formatPrice } from '../data/plans';
import api from '../services/api';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function pct(used, limit) {
  if (!limit) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

export default function Subscription() {
  const { user, subscription, usage, loading, requestPlanChange, cancelSubscription, refetchSubscription, refetchUsage } = useAuth();
  const navigate = useNavigate();
  const [openPlans, setOpenPlans] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (user?.token && (!subscription || !usage)) {
      refetchSubscription();
      refetchUsage();
    }
  }, [user?.token, refetchSubscription, refetchUsage]);

  const planId = subscription?.planId || user?.plan || 'free';
  const plan = getPlan(planId);
  const isPaid = plan.isPaid;
  const status = subscription?.status || (isPaid ? 'pending' : 'active');

  const showToast = (msg, type = 'success') => {
    setMessage({ msg, type });
    setTimeout(() => setMessage(null), 4000);
  };

  const handleUpgrade = async (pid) => {
    const plan = getPlan(pid);
    if (plan.isPaid) {
      navigate(`/payment?plan=${pid}`);
      return;
    }
    try {
      await requestPlanChange(pid);
      showToast(`Upgrade request to ${getPlan(pid).name} submitted.`);
    } catch (err) {
      showToast(err.message || 'Upgrade failed', 'error');
    }
  };

  const handleCancel = async () => {
    if (!confirm('Cancel your subscription? You will revert to the Free plan.')) return;
    try {
      await cancelSubscription();
      showToast('Subscription cancelled. You are now on the Free plan.');
    } catch (err) {
      showToast(err.message || 'Cancel failed', 'error');
    }
  };

  const usageItems = [
    {
      key: 'aiContentGenerations',
      label: 'AI Content Generations',
      icon: BarChart3,
      used: usage?.usage?.aiContentGenerations?.used ?? 0,
      limit: usage?.usage?.aiContentGenerations?.limit ?? plan.limits.aiContentGenerations,
      note: 'per month',
    },
    {
      key: 'aiImageGenerations',
      label: 'AI Image Generations',
      icon: Clock,
      used: usage?.usage?.aiImageGenerations?.used ?? 0,
      limit: usage?.usage?.aiImageGenerations?.limit ?? plan.limits.aiImageGenerations,
      note: 'per month',
    },
    {
      key: 'competitorAnalyses',
      label: 'Competitor Analyses',
      icon: Users,
      used: usage?.usage?.competitorAnalyses?.used ?? 0,
      limit: usage?.usage?.competitorAnalyses?.limit ?? plan.limits.competitorAnalyses,
      note: 'tracked competitors',
    },
    {
      key: 'scheduledPosts',
      label: 'Scheduled Posts',
      icon: Send,
      used: usage?.usage?.scheduledPosts?.used ?? 0,
      limit: usage?.usage?.scheduledPosts?.limit ?? plan.limits.scheduledPosts,
      note: 'per month',
    },
    {
      key: 'connectedSocialAccounts',
      label: 'Connected Social Accounts',
      icon: Building,
      used: usage?.usage?.connectedSocialAccounts?.used ?? 0,
      limit: usage?.usage?.connectedSocialAccounts?.limit ?? plan.limits.connectedSocialAccounts,
      note: 'accounts',
    },
    {
      key: 'businessProfiles',
      label: 'Business Profiles',
      icon: Building,
      used: usage?.usage?.businessProfiles?.used ?? 0,
      limit: usage?.usage?.businessProfiles?.limit ?? plan.limits.businessProfiles,
      note: 'profiles',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1 flex items-center gap-3">
            <Crown size={20} className="text-violet-600" /> Subscription &amp; Billing
          </h1>
          <p className="text-slate-500">Manage your plan, usage, and billing in Pakistani Rupees (PKR).</p>
        </div>
        <button
          onClick={() => setOpenPlans(true)}
          className="gradient-brand text-white px-5 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2 hover:opacity-95 sm:w-auto w-full"
        >
          <ArrowRight size={16} /> View Plans
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-sm ${
          message.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {message.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          {message.msg}
        </div>
      )}

      {/* Current Plan */}
      <section className="glass-card p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
          <Crown size={18} className="text-violet-600" /> Current Plan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Plan Name</p>
            <p className="text-xl font-bold text-slate-900">{plan.name}</p>
          </div>
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Monthly Price</p>
            <p className="text-xl font-bold text-slate-900">
              {isPaid ? formatPrice(plan.priceMonthly) : 'Rs. 0'}
              <span className="text-sm text-slate-500 font-normal"> / month</span>
            </p>
            {isPaid && status === 'pending' && (
              <p className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded inline-block">Pending admin activation</p>
            )}
          </div>
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</p>
            <p className={`text-sm font-bold ${status === 'active' ? 'text-emerald-600' : status === 'pending' ? 'text-amber-600' : 'text-rose-600'}`}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </p>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Subscription Start</p>
            <p className="text-slate-700">{formatDate(subscription?.startDate)}</p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Next Renewal / Expiry</p>
            <p className="text-slate-700">{formatDate(subscription?.expiryDate || '-')}</p>
          </div>
        </div>
      </section>

      {/* Usage Overview */}
      <section className="glass-card p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
          <BarChart3 size={18} className="text-violet-600" /> Usage Overview
        </h2>
        <p className="text-sm text-slate-500 mb-6">Usage resets at the start of each calendar month.</p>

        <div className="space-y-4">
          {usageItems.map((item) => {
            const percentage = pct(item.used, item.limit);
            const reached = item.limit > 0 && item.used >= item.limit;
            const disabled = item.limit === 0 && plan.id === 'free';
            return (
              <div key={item.key} className="group">
                <div className="flex justify-between items-start mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      reached ? 'bg-rose-100 text-rose-600' : disabled ? 'bg-slate-100 text-slate-400' : 'bg-violet-100 text-violet-600'
                    }`}>
                      <item.icon size={12} />
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                  </div>
                  <span className={`text-xs font-bold ${
                    reached ? 'text-rose-600' : 'text-slate-600'
                  }`}>
                    {item.limit === 0 ? '—' : `${item.used} / ${item.limit}`}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      reached
                        ? 'bg-rose-500'
                        : percentage >= 75
                        ? 'bg-amber-500'
                        : 'bg-gradient-to-r from-violet-500 to-blue-500'
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <div className="flex justify-between mt-1 text-xs">
                  <span className="text-slate-500">{item.note}</span>
                  {reached && (
                    <span className="text-xs text-rose-600 font-medium">Limit reached</span>
                  )}
                  {disabled && (
                    <span className="text-xs text-slate-400">Not available on Free</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Subscription Actions */}
      <section className="glass-card p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
          <Phone size={18} className="text-violet-600" /> Subscription Actions
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Upgrade Plan</p>
            <p className="text-sm text-slate-600 mb-3">Move to a higher tier with more limits.</p>
            {isPaid && status === 'active' ? (
              <button
                onClick={() => handleUpgrade('agency')}
                className="w-full bg-slate-900 text-white py-3 rounded-lg text-sm font-semibold hover:bg-slate-800 transition"
              >
                Upgrade to Business
              </button>
            ) : status === 'pending' ? (
              <button disabled className="w-full bg-slate-200 text-slate-500 py-3 rounded-lg text-sm font-semibold cursor-not-allowed">
                Pending Activation
              </button>
            ) : (
              <button
                onClick={() => handleUpgrade('pro')}
                className="w-full gradient-brand text-white py-3 rounded-lg text-sm font-semibold hover:opacity-95 transition shadow-md"
              >
                Upgrade to Professional
              </button>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Downgrade / Cancel</p>
            <p className="text-sm text-slate-600 mb-3">Revert to the Free plan at any time.</p>
            {plan.id === 'free' ? (
              <button disabled className="w-full bg-slate-200 text-slate-500 py-3 rounded-lg text-sm font-semibold cursor-not-allowed">
                Already on Free
              </button>
            ) : status === 'pending' ? (
              <button disabled className="w-full bg-slate-200 text-slate-500 py-3 rounded-lg text-sm font-semibold cursor-not-allowed">
                Complete Pending First
              </button>
            ) : (
              <button
                onClick={handleCancel}
                className="w-full border border-rose-200 text-rose-600 py-3 rounded-lg text-sm font-semibold hover:bg-rose-50 transition"
              >
                Cancel Subscription
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Plan Features</p>
          <ul className="space-y-2 text-sm text-slate-600">
            {plan.features.map((feat, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 size={15} className="text-violet-600 shrink-0 mt-0.5" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Plan picker modal (inline) */}
      {openPlans && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-app-border rounded-2xl w-full max-w-md p-6 relative shadow-lift">
            <button onClick={() => setOpenPlans(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-900">
              <X size={20} />
            </button>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Available Plans</h3>
            <div className="space-y-3">
              {PLANS.map((p) => {
                const isCurrent = planId === p.id;
                return (
                  <div key={p.id} className={`p-4 rounded-xl border ${
                    isCurrent
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 bg-white hover:border-violet-300 transition'
                  }`}>
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-bold text-slate-900">{p.name}</span>
                      {isCurrent && (
                        <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Current</span>
                      )}
                    </div>
                    <div className="text-xl font-bold text-slate-900 mb-1">
                      {isPaid ? formatPrice(p.priceMonthly) : 'Rs. 0'}
                      <span className="text-xs text-slate-500 ml-1">/ month</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-3">{p.description}</p>
                    {(() => {
                      if (isCurrent) {
                        return (
                          <button disabled className="w-full bg-slate-100 text-slate-400 py-2 rounded-lg text-sm font-semibold cursor-not-allowed">
                            Current Plan
                          </button>
                        );
                      }
                      if (p.isPaid && status === 'pending') {
                        return (
                          <button disabled className="w-full bg-slate-200 text-slate-500 py-2 rounded-lg text-sm font-semibold cursor-not-allowed">
                            Pending Activation
                          </button>
                        );
                      }
                      if (p.isPaid) {
                        return (
                          <button
                            onClick={() => { handleUpgrade(p.id); setOpenPlans(false); }}
                            className="w-full gradient-brand text-white py-2 rounded-lg text-sm font-semibold hover:opacity-95"
                          >
                            Request Upgrade
                          </button>
                        );
                      }
                      return (
                        <button
                          onClick={() => { handleUpgrade(p.id); setOpenPlans(false); }}
                          className="w-full bg-slate-900 text-white py-2 rounded-lg text-sm font-semibold hover:bg-slate-800"
                        >
                          Switch to Free
                        </button>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
