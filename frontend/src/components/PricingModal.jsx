import { useState } from 'react';
import { X, Check, Crown, Loader2, Sparkles, AlertTriangle, Clock } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { PLANS, getPlan, formatPrice } from '../data/plans';

export default function PricingModal({ isOpen, onClose }) {
  const { user, updatePlan } = useAuth();
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const currentPlanId = user?.plan || 'free';
  const currentPlan = getPlan(currentPlanId);
  const hasPendingRequest = user?.subscriptionStatus === 'pending' || user?.requestedPlan;

  const handleSelectPlan = async (planKey) => {
    if (planKey === currentPlanId) {
      setErrorMsg(`You are already on the ${currentPlan.name} plan.`);
      setTimeout(() => setErrorMsg(''), 3000);
      return;
    }
    if (hasPendingRequest) {
      setErrorMsg('You already have a pending upgrade request awaiting admin activation.');
      setTimeout(() => setErrorMsg(''), 3000);
      return;
    }
    const plan = getPlan(planKey);
    if (plan.isPaid && !confirm(`Upgrade to ${plan.name} (${formatPrice(plan.priceMonthly)}/month)? This request will be reviewed by an administrator before activation.`)) {
      return;
    }

    setLoadingPlan(planKey);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const data = await updatePlan(planKey);
      if (data.status === 'pending') {
        setSuccessMsg(`Upgrade request to ${plan.name} submitted. Awaiting admin activation.`);
      } else {
        setSuccessMsg(`Successfully switched to ${plan.name} plan!`);
      }
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
      }, 2000);
    } catch (err) {
      setErrorMsg(err || 'Failed to update plan');
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setLoadingPlan(null);
    }
  };

    return (
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-md z-[100] flex items-center justify-center p-4 overflow-y-auto min-h-[100dvh]">
        <div className="bg-white border border-app-border rounded-3xl w-full max-w-[1024px] overflow-hidden shadow-2xl animate-rise my-4 sm:my-8">
        <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-app-border flex justify-between items-center gap-3 bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 shrink-0 rounded-xl gradient-brand flex items-center justify-center text-white">
              <Crown size={20} />
            </span>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">Choose Your Plan</h3>
              <p className="text-xs text-slate-500 whitespace-normal">All prices are monthly in Pakistani Rupees (Rs.).</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="shrink-0 text-slate-400 hover:text-slate-900 transition-colors p-2 rounded-xl hover:bg-slate-200/50">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 sm:p-6 md:p-8 space-y-6">
          {successMsg && (
            <div className="bg-emerald-50/10 border border-emerald-500/30 text-emerald-700 font-medium text-center p-4 rounded-2xl flex items-center justify-center gap-2">
              <Sparkles size={18} /> {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="bg-rose-50/10 border border-rose-500/30 text-rose-700 font-medium text-center p-4 rounded-2xl flex items-center justify-center gap-2">
              <AlertTriangle size={18} /> {errorMsg}
            </div>
          )}
          {hasPendingRequest && (
            <div className="bg-amber-50/10 border border-amber-200 text-amber-800 font-medium text-center p-4 rounded-2xl flex items-center justify-center gap-2">
              <Clock size={18} />
              <span>You have a pending upgrade request awaiting admin activation.</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 lg:gap-8">
            {PLANS.map((plan) => {
              const isCurrent = currentPlanId === plan.id;
              const isPro = plan.popular;
              const priceLabel = plan.priceMonthly === 0 ? 'forever' : 'per month';
              const disabled = isCurrent || loadingPlan !== null || hasPendingRequest;

              return (
                  <div
                    key={plan.id}
                    className={`min-w-0 rounded-2xl p-6 flex flex-col justify-between transition-all relative ${
                    isPro
                      ? 'border-2 border-violet-500 shadow-xl bg-gradient-to-b from-violet-50/50 to-white ring-4 ring-violet-500/10'
                      : isCurrent
                      ? 'border-2 border-emerald-500 bg-emerald-50'
                      : 'border border-app-border bg-white hover:border-slate-300 shadow-sm'
                  }`}
                >
                  {isPro && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 gradient-brand text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                      Most Popular
                    </span>
                  )}
                  {isCurrent && (
                    <span className="absolute -top-3 right-3 bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      Current Plan
                    </span>
                  )}

                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="font-bold text-slate-900 text-lg">{plan.name}</h4>
                      {plan.isPaid && !isCurrent && (
                        <span className="bg-amber-100 text-amber-700 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                          Paid • Pending activation
                        </span>
                      )}
                    </div>
                    <div className="mb-4">
                      <span className="text-3xl md:text-4xl font-extrabold text-slate-900">
                        {formatPrice(plan.priceMonthly)}
                      </span>
                      <span className="text-xs text-slate-500 ml-1">/ {priceLabel}</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-6 leading-relaxed">{plan.description}</p>

                    <div className="space-y-2.5 mb-6">
                      {plan.features.map((feat, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 min-w-0">
                          <Check size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                          <span className="min-w-0">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => handleSelectPlan(plan.id)}
                    disabled={disabled}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                      isCurrent
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : disabled
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : isPro
                        ? 'gradient-brand text-white shadow-md hover:opacity-95'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {loadingPlan === plan.id ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Processing...
                      </>
                    ) : isCurrent ? (
                      'Active Plan'
                    ) : hasPendingRequest ? (
                      'Pending Activation'
                    ) : plan.isPaid ? (
                      `Request Upgrade to ${plan.name}`
                    ) : (
                      `Choose ${plan.name}`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
