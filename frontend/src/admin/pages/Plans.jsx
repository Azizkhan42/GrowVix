import { useState, useEffect } from 'react';
import {
  Briefcase,
  Crown,
  Search,
  Edit2,
  Trash2,
  Plus,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

export default function AdminPlans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setLoading(true);
      const { data } = await adminApi.get('/admin/plans');
      setPlans(data.plans);
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load plans' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (plan) => {
    const updates = {};
    if (editing.name) updates.name = editing.name;
    if (editing.description) updates.description = editing.description;
    if (editing.priceMonthly !== undefined) updates.priceMonthly = Number(editing.priceMonthly);
    if (editing.isPaid !== undefined) updates.isPaid = editing.isPaid;
    if (editing.isActive !== undefined) updates.isActive = editing.isActive;
    updates.limits = {
      businessProfiles: Number(editing.limits?.businessProfiles || 0),
      competitorAnalyses: Number(editing.limits?.competitorAnalyses || 0),
      aiContentGenerations: Number(editing.limits?.aiContentGenerations || 0),
      aiImageGenerations: Number(editing.limits?.aiImageGenerations || 0),
      scheduledPosts: Number(editing.limits?.scheduledPosts || 0),
      connectedSocialAccounts: Number(editing.limits?.connectedSocialAccounts || 0),
    };

    try {
      await adminApi.patch(`/admin/plans/${plan.planId}`, updates);
      setToast({ type: 'success', message: 'Plan updated successfully' });
      setEditing(null);
      loadPlans();
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to update plan' });
    }
  };

  const getFieldValue = (plan, field) => {
    if (field === 'priceMonthly') return plan.priceMonthly;
    if (field.startsWith('limits.')) {
      const key = field.split('.')[1];
      return plan.limits?.[key] ?? 0;
    }
    return plan[field] ?? '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Plans & Pricing</h1>
          <p className="text-slate-500">Configure subscription plans and limits</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">Plan</th>
                <th className="pb-3 px-4">Description</th>
                <th className="pb-3 px-4">Price/Month</th>
                <th className="pb-3 px-4">Type</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading plans...</td></tr>
              ) : plans.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">No plans found</td></tr>
              ) : (
                plans.map((plan) => {
                  const isEditing = editing?.id === plan.planId;
                  const fields = isEditing ? {
                    name: editing.name || plan.name,
                    description: editing.description || plan.description,
                    priceMonthly: editing.priceMonthly !== undefined ? editing.priceMonthly : plan.priceMonthly,
                    isPaid: editing.isPaid !== undefined ? editing.isPaid : plan.isPaid,
                    isActive: editing.isActive !== undefined ? editing.isActive : plan.isActive,
                    limits: editing.limits || plan.limits,
                  } : plan;

                  return (
                    <tr key={plan.planId} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-600">
                            <Crown size={16} />
                          </div>
                          <div className="min-w-0">
                            {isEditing ? (
                              <input
                                value={fields.name}
                                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                                className="text-sm font-semibold text-slate-900 border-b border-slate-200 focus:border-violet-500 focus:outline-none bg-transparent px-1"
                              />
                            ) : (
                              <p className="text-sm font-semibold text-slate-900">{plan.name}</p>
                            )}
                            <p className="text-xs text-slate-500">{plan.planId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        {isEditing ? (
                          <input
                            value={fields.description}
                            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                            className="text-sm text-slate-600 border-b border-slate-200 focus:border-violet-500 focus:outline-none bg-transparent px-1"
                          />
                        ) : (
                          <p className="text-sm text-slate-600 truncate max-w-xs">{plan.description}</p>
                        )}
                      </td>
                      <td className="p-4">
                        {isEditing ? (
                          <input
                            type="number"
                            value={fields.priceMonthly}
                            onChange={(e) => setEditing({ ...editing, priceMonthly: e.target.value })}
                            className="text-sm font-medium text-slate-900 border-b border-slate-200 focus:border-violet-500 focus:outline-none bg-transparent px-1"
                          />
                        ) : (
                          <span className="text-sm font-medium text-slate-900">Rs. {plan.priceMonthly.toLocaleString()}</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          plan.isPaid ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-600'
                        }`}>{plan.isPaid ? 'Paid' : 'Free'}</span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          plan.isActive !== false ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                        }`}>{plan.isActive !== false ? 'Active' : 'Inactive'}</span>
                      </td>
                      <td className="p-4 text-right">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleUpdate(plan)}
                              className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 transition"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditing(null)}
                              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition"
                            >
                              <XIcon size={14} />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setEditing({
                              id: plan.planId,
                              name: plan.name,
                              description: plan.description,
                              priceMonthly: plan.priceMonthly,
                              isPaid: plan.isPaid,
                              isActive: plan.isActive,
                              limits: { ...plan.limits },
                            })}
                            className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                            title="Edit Plan"
                          >
                            <Edit2 size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {editing && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Limits</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { key: 'businessProfiles', label: 'Business Profiles' },
                { key: 'competitorAnalyses', label: 'Competitor Analyses' },
                { key: 'aiContentGenerations', label: 'AI Content/Month' },
                { key: 'aiImageGenerations', label: 'AI Images/Month' },
                { key: 'scheduledPosts', label: 'Scheduled Posts' },
                { key: 'connectedSocialAccounts', label: 'Social Accounts' },
              ].map((field) => (
                <div key={field.key} className="flex flex-col gap-1">
                  <label className="text-xs text-slate-500">{field.label}</label>
                  <input
                    type="number"
                    value={editing.limits[field.key] ?? ''}
                    onChange={(e) => setEditing({
                      ...editing,
                      limits: { ...editing.limits, [field.key]: e.target.value },
                    })}
                    className="h-9 rounded-lg border border-slate-200 bg-white pl-3 pr-3 text-xs text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {confirmDialog && (
        <ConfirmDialog
          open={confirmDialog.open}
          title={confirmDialog.title}
          message={confirmDialog.message}
          onConfirm={confirmDialog.onConfirm}
          onClose={() => setConfirmDialog(null)}
          destructive={confirmDialog.destructive}
        />
      )}

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

function XIcon({ size = 14 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
