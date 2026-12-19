import { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  Image,
  FileText,
  MoreHorizontal,
  Loader2,
} from 'lucide-react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

const STATUS_COLORS = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-rose-50 text-rose-700',
};

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ status: '', paymentMethod: '', search: '' });
  const [loading, setLoading] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [viewing, setViewing] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.status, filters.paymentMethod, filters.search, pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const { data } = await adminApi.get('/admin/payments', {
        params: { page: pagination.page, limit: pagination.limit, ...filters },
      });
      setPayments(data.payments);
      setPagination((prev) => ({ ...prev, total: data.pagination.total, pages: data.pagination.pages }));
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load payments' });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (payment) => {
    setConfirmDialog({
      open: true,
      title: 'Approve Payment',
      message: `Approve payment of Rs. ${payment.amount} for ${payment.planName} from ${payment.userId?.name || 'Unknown'}? This will activate their subscription.`,
      onConfirm: async () => {
        try {
          await adminApi.patch(`/admin/payments/${payment._id}/approve`);
          setToast({ type: 'success', message: 'Payment approved and subscription activated' });
          loadData();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to approve payment' });
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  const handleReject = async (payment) => {
    setConfirmDialog({
      open: true,
      title: 'Reject Payment',
      message: `Reject payment of Rs. ${payment.amount} for ${payment.planName} from ${payment.userId?.name || 'Unknown'}?`,
      onConfirm: async () => {
        const reason = window.prompt('Rejection reason (required):');
        if (!reason || !reason.trim()) {
          setToast({ type: 'error', message: 'Rejection reason is required.' });
          return;
        }
        try {
          await adminApi.patch(`/admin/payments/${payment._id}/reject`, { adminNote: reason.trim() });
          setToast({ type: 'success', message: 'Payment rejected' });
          loadData();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to reject payment' });
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  const handleView = (payment) => {
    setViewing(payment);
  };

  const statusBadge = (status) => {
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[status] || 'bg-slate-50 text-slate-600'}`}>
        {status}
      </span>
    );
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Payment Management</h1>
          <p className="text-slate-500">Review and verify manual payments</p>
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={filters.paymentMethod}
            onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Methods</option>
            <option value="easypaisa">Easypaisa</option>
            <option value="jazzcash">JazzCash</option>
          </select>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email or transaction ID..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">Transaction ID</th>
                <th className="pb-3 px-4">Customer</th>
                <th className="pb-3 px-4">Plan</th>
                <th className="pb-3 px-4">Amount</th>
                <th className="pb-3 px-4">Method</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading payments...</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">No payments found</td></tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{p.transactionId}</p>
                        <p className="text-xs text-slate-500">{formatDate(p.createdAt)}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{p.userId?.name || 'Unknown User'}</p>
                        <p className="text-xs text-slate-500 truncate">{p.userId?.email || '-'}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm font-medium text-slate-700">{p.planName || p.planId}</span>
                    </td>
                    <td className="p-4 text-sm text-slate-600">Rs. {p.amount?.toLocaleString() ?? '0'}</td>
                    <td className="p-4">
                      <span className={`text-xs font-medium capitalize ${p.paymentMethod === 'easypaisa' ? 'text-blue-600' : 'text-indigo-600'}`}>
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="p-4">{statusBadge(p.status)}</td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleView(p)}
                          className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                          title="View Details"
                        >
                          <Eye size={16} />
                        </button>
                        {p.status === 'pending' && (
                          <button
                            onClick={() => handleApprove(p)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                            title="Approve"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                        )}
                        {p.status === 'pending' && (
                          <button
                            onClick={() => handleReject(p)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Reject"
                          >
                            <AlertCircle size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pt-3 border-t border-app-border">
          <div className="text-xs text-slate-500">
            Showing {payments.length} of {pagination.total} items
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1 || loading}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-600 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-slate-50"
            >
              <MoreHorizontal size={14} /> Prev
            </button>
            <span className="px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-900">
              Page {pagination.page} of {pagination.pages}
            </span>
            <button
              onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page === pagination.pages || loading}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-600 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-slate-50"
            >
              Next <MoreHorizontal size={14} />
            </button>
          </div>
        </div>
      </div>

      {viewing && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white border border-app-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-lift relative">
            <button
              onClick={() => setViewing(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-900"
            >
              <MoreHorizontal size={20} />
            </button>
            <div className="p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">Payment Details</h3>
                  <p className="text-sm text-slate-500">Transaction: {viewing.transactionId}</p>
                </div>
                <span className={`px-3 py-1 rounded-md text-xs font-semibold ${STATUS_COLORS[viewing.status] || 'bg-slate-100 text-slate-600'}`}>
                  {viewing.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Customer</p>
                    <p className="text-sm font-medium text-slate-900">{viewing.userId?.name || 'Unknown'}</p>
                    <p className="text-xs text-slate-500">{viewing.userId?.email || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Plan</p>
                    <p className="text-sm font-medium text-slate-900">{viewing.planName || viewing.planId}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Amount</p>
                    <p className="text-sm font-medium text-slate-900">Rs. {viewing.amount?.toLocaleString() ?? '0'} {viewing.currency}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Payment Method</p>
                    <p className="text-sm font-medium text-slate-900 capitalize">{viewing.paymentMethod}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Payment Date</p>
                    <p className="text-sm font-medium text-slate-900">{formatDate(viewing.paymentDate)}</p>
                  </div>
                  {viewing.notes && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Notes</p>
                      <p className="text-sm text-slate-700">{viewing.notes}</p>
                    </div>
                  )}
                  {viewing.adminNote && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Admin Note</p>
                      <p className="text-sm text-amber-800">{viewing.adminNote}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Receipt</p>
                    {viewing.receiptUrl ? (
                      <div className="flex items-center gap-3">
                        <Image size={20} className="text-slate-400" />
                        <a
                          href={viewing.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-violet-600 hover:underline"
                        >
                          View Receipt
                        </a>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No receipt</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Status History</p>
                    <p className="text-sm text-slate-500">Submitted: {formatDate(viewing.createdAt)}</p>
                    {viewing.verifiedAt && (
                      <p className="text-sm text-slate-500">Verified: {formatDate(viewing.verifiedAt)}</p>
                    )}
                    {viewing.verifiedBy && (
                      <p className="text-sm text-slate-500">Verified by: {viewing.verifiedBy?.name || 'Admin'}</p>
                    )}
                  </div>
                </div>
              </div>

              {viewing.status === 'pending' && (
                <div className="mt-6 pt-6 border-t border-slate-100 flex gap-3">
                  <button
                    onClick={() => handleApprove(viewing)}
                    className="flex-1 py-3 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 flex items-center justify-center gap-2 hover:bg-emerald-100 transition"
                  >
                    <CheckCircle2 size={16} /> Approve
                  </button>
                  <button
                    onClick={() => handleReject(viewing)}
                    className="flex-1 py-3 rounded-lg bg-rose-50 text-rose-700 font-semibold border border-rose-200 flex items-center justify-center gap-2 hover:bg-rose-100 transition"
                  >
                    <AlertCircle size={16} /> Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmDialog && (
        <ConfirmDialog
          open={confirmDialog.open}
          title={confirmDialog.title}
          message={confirmDialog.message}
          onConfirm={confirmDialog.onConfirm}
          onClose={() => setConfirmDialog(null)}
        />
      )}

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
