import { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  UserPlus,
  UserX,
  UserCheck,
  Shield,
  RefreshCw,
  MoreHorizontal,
  Mail,
  Clock,
  Trash2,
  Edit3,
  ChevronRight,
} from 'lucide-react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', role: '', status: '', plan: '' });
  const [loading, setLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, [filters.search, filters.role, filters.status, filters.plan, pagination.page]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...(filters.search && { search: filters.search }),
        ...(filters.role && { role: filters.role }),
        ...(filters.status && { status: filters.status }),
        ...(filters.plan && { plan: filters.plan }),
      });
      const { data } = await adminApi.get(`/admin/users?${params}`);
      setUsers(data.users);
      setPagination((prev) => ({ ...prev, total: data.pagination.total, pages: data.pagination.pages }));
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load users' });
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (user, action) => {
    setConfirmDialog({
      open: true,
      title: `Confirm ${action}`,
      message: `Are you sure you want to ${action} the account of ${user.name} (${user.email})?`,
      onConfirm: async () => {
        try {
          await adminApi.patch(`/admin/users/${user._id}/status`, { action });
          setToast({ type: 'success', message: `Account ${action}d successfully` });
          fetchUsers();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to update account' });
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  const handleDelete = async (user) => {
    setConfirmDialog({
      open: true,
      title: 'Delete Account',
      message: `Are you sure you want to permanently delete the account of ${user.name} (${user.email})? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          await adminApi.delete(`/admin/users/${user._id}`);
          setToast({ type: 'success', message: 'Account deleted successfully' });
          fetchUsers();
        } catch (err) {
          setToast({ type: 'error', message: err.response?.data?.message || 'Failed to delete account' });
        } finally {
          setConfirmDialog(null);
        }
      },
      destructive: true,
    });
  };

  const handleChangeRole = async (user, role) => {
    try {
      await adminApi.patch(`/admin/users/${user._id}/role`, { role });
      setToast({ type: 'success', message: `Role changed to ${role}` });
      fetchUsers();
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to change role' });
    }
  };

  const statusBadge = (status) => {
    const isSuspended = status === 'suspended' || status === false;
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isSuspended ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
        {isSuspended ? 'Suspended' : 'Active'}
      </span>
    );
  };

  const roleBadge = (role) => {
    const colors = { admin: 'bg-violet-50 text-violet-700', user: 'bg-slate-100 text-slate-600' };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[role] || colors.user}`}>
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </span>
    );
  };

  const planBadge = (plan) => {
    const labels = { free: 'Free', pro: 'Professional', agency: 'Business' };
    return (
      <span className="text-xs font-medium text-slate-500 capitalize">{labels[plan] || plan}</span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">User Management</h1>
          <p className="text-slate-500">Manage platform users, accounts, and roles</p>
        </div>
        <button
          onClick={() => setConfirmDialog({
            open: true,
            title: 'Add User',
            message: 'User creation is handled through the public registration page.',
            onConfirm: () => setConfirmDialog(null),
          })}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition"
        >
          <UserPlus size={16} /> Add User
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <select
            value={filters.role}
            onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Roles</option>
            <option value="admin">Administrator</option>
            <option value="user">User</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            value={filters.plan}
            onChange={(e) => setFilters({ ...filters, plan: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
          >
            <option value="">All Plans</option>
            <option value="free">Free</option>
            <option value="pro">Professional</option>
            <option value="agency">Business</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">User</th>
                <th className="pb-3 px-4">Email</th>
                <th className="pb-3 px-4">Role</th>
                <th className="pb-3 px-4">Plan</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">Registered</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">Loading users...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">No users found</td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-medium text-slate-600">
                          {user.name?.charAt(0) || 'U'}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{user.name}</p>
                          {user.isActive === false && <span className="text-[10px] text-rose-500 flex items-center gap-1"><Clock size={10} /> Suspended</span>}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600 truncate max-w-xs">{user.email}</td>
                    <td className="p-4">{roleBadge(user.role)}</td>
                    <td className="p-4">{planBadge(user.plan)}</td>
                    <td className="p-4">{statusBadge(user.isActive)}</td>
                    <td className="p-4 text-sm text-slate-500">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleToggleStatus(user, user.isActive === false ? 'activate' : 'suspend')}
                          className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                          title={user.isActive === false ? 'Activate Account' : 'Suspend Account'}
                        >
                          {user.isActive === false ? <UserCheck size={16} /> : <UserX size={16} />}
                        </button>
                        <button
                          onClick={() => handleChangeRole(user, user.role === 'admin' ? 'user' : 'admin')}
                          className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                          title="Change Role"
                        >
                          <Shield size={16} />
                        </button>
                        <button
                          onClick={() => setConfirmDialog({
                            open: true,
                            title: 'Edit User Details',
                            message: `Edit details for ${user.name}`,
                            onConfirm: () => setConfirmDialog(null),
                          })}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Edit Details"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Delete Account"
                        >
                          <Trash2 size={16} />
                        </button>
                        <button
                          onClick={() => setConfirmDialog({
                            open: true,
                            title: 'User Details',
                            message: `View details for ${user.name}`,
                            onConfirm: () => setConfirmDialog(null),
                          })}
                          className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                          title="View Details"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.total > 0 && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-xs text-slate-500">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} users
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => pagination.page > 1 && setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                disabled={pagination.page <= 1}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 disabled:opacity-50 disabled:pointer-events-none hover:bg-slate-50 transition"
              >
                Previous
              </button>
              <button
                onClick={() => pagination.page < pagination.pages && setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                disabled={pagination.page >= pagination.pages}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 disabled:opacity-50 disabled:pointer-events-none hover:bg-slate-50 transition"
              >
                Next
              </button>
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
