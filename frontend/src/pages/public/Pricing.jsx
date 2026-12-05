import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, CheckCircle2, ArrowRight, Crown } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { PLANS, getPlan, formatPrice } from '../../data/plans';

export default function Pricing() {
  const { user } = useAuth();
  const currentPlanId = user?.plan || 'free';
  const currentPlan = getPlan(currentPlanId);

  return (
    <div className="flex flex-col">
      {/* Header */}
      <section className="bg-gradient-to-b from-white via-violet-50/30 to-slate-50 py-16 lg:py-24 text-center">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-100 border border-violet-200 text-violet-700 text-xs font-semibold uppercase tracking-wider">
            <Sparkles size={14} /> Simple Pricing
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
            Invest in Growth, Not Complexity
          </h1>
          <p className="text-base sm:text-lg lg:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Choose the ideal plan for your business with clear pricing in PKR and no hidden fees.
          </p>

          <p className="text-sm text-slate-400">
            All prices are monthly in Pakistani Rupees (Rs.). Free plan is forever.
          </p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-16 sm:py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
            {PLANS.map((plan) => {
              const isCurrent = currentPlanId === plan.id;
              const isPro = plan.popular;
              const priceLabel = plan.priceMonthly === 0 ? 'forever' : '/ month';

              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl bg-white p-6 sm:p-8 shadow-soft flex flex-col h-full relative transition-all duration-300 hover:shadow-lift ${
                    isPro
                      ? 'border-2 border-violet-600 shadow-lift'
                      : 'border border-slate-200'
                  } ${isCurrent ? 'ring-2 ring-violet-500 bg-violet-50' : ''}`}
                >
                  {isPro && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full gradient-brand px-3 py-1 text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider">
                      Most Popular
                    </div>
                  )}
                  {isCurrent && !isPro && (
                    <div className="absolute -top-3.5 right-4 whitespace-nowrap rounded-full bg-emerald-100 px-3 py-1 text-[11px] sm:text-xs font-bold text-emerald-700 uppercase tracking-wider">
                      Current Plan
                    </div>
                  )}

                  <div className="flex-1">
                    <p className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                      {plan.name}
                    </p>
                    <div className="flex flex-wrap items-baseline gap-x-1 gap-y-0 mb-4">
                      <span className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                        {formatPrice(plan.priceMonthly)}
                      </span>
                      <span className="text-xs sm:text-sm text-slate-500">
                        / {priceLabel}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mb-6">{plan.description}</p>
                    <ul className="space-y-3 text-sm text-slate-600 mb-8">
                  {plan.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 size={16} className="text-violet-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                  </ul>
                  </div>

                  {(() => {
                    if (isCurrent) {
                      return (
                        <button
                          disabled
                          className="w-full rounded-xl py-3 text-center text-sm font-semibold bg-slate-100 text-slate-400 cursor-not-allowed"
                        >
                          Active Plan
                        </button>
                      );
                    }
                    if (plan.isPaid) {
                      return (
                        <button
                          onClick={() => window.dispatchEvent(new CustomEvent('open-pricing'))}
                          className={`w-full rounded-xl py-3 text-center text-sm font-semibold transition ${
                            isPro
                              ? 'gradient-brand text-white shadow-soft hover:opacity-95'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          Upgrade to {plan.name}
                        </button>
                      );
                    }
                    return (
                      <Link
                        to="/signup"
                        className="w-full rounded-xl py-3 text-center text-sm font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
                      >
                        {plan.cta}
                      </Link>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Comparison & FAQ notice */}
      <section className="py-16 sm:py-20 bg-white text-center border-t border-slate-200">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-6">
          <h3 className="text-2xl sm:text-3xl font-bold text-slate-900">Need a custom enterprise solution?</h3>
          <p className="text-slate-600">Contact our sales team for custom API limits, SSO, and dedicated infrastructure.</p>
          <div className="pt-2">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-6 sm:px-8 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              <span>Contact Sales</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
