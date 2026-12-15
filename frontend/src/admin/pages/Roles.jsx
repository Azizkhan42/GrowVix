import { useState, useEffect } from 'react';
import { Shield, User, Plus, Edit, Trash2, Save, X as XIcon } from 'lucide-react';
import adminApi from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';

const ROLES = [
  { id: 'user', label: 'User', description: 'Standard platform user with basic access' },
  { id: 'admin', label: 'Administrator', description: 'Full platform access and management capabilities' },
];

export default function AdminRoles() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [newRole, setNewRole] = useState('user');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data } = await adminApi.get('/admin/users?limit=100');
      setUsers(data.users.filter((u) => u.role !== 'admin' || u._id === JSON.parse(localStorage.getItem('user') || 'null')._id));
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to load users' });
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (user, role) => {
    if (user.role === 'admin' && role === 'user') {
      setToast({ type: 'error', message: 'Cannot demote administrator accounts' });
      return;
    }
    try {
      await adminApi.patch(`/admin/users/${user._id}/role`, { role });
      setToast({ type: 'success', message: `Changed ${user.name}'s role to ${role}` });
      loadUsers();
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to change role' });
    }
  };

  const handleCreateRole = async () => {
    try {
      await adminApi.post('/admin/support/tickets', {
        subject: 'Role Assignment Request',
        description: `Request to assign ${newRole} role via admin panel`,
        priority: 'medium',
      });
      setToast({ type: 'success', message: 'Role request submitted' });
      setNewRole('user');
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Failed to submit request' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Roles & Permissions</h1>
        <p className="text-slate-500">Manage user roles and platform permissions</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 mb-2">Available Roles</h2>
            <p className="text-xs text-slate-500">Two role types: User and Administrator</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 pl-4 pr-10 text-sm text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
            <button
              onClick={handleCreateRole}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition"
            >
              <Plus size={16} /> Assign Role
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-4">User</th>
                <th className="pb-3 px-4">Email</th>
                <th className="pb-3 px-4">Current Role</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-400">Loading users...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-400">No users found</td></tr>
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
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600 truncate max-w-xs">{user.email}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        user.role === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-600'
                      }`}>{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</span>
                    </td>
                    <td className="p-4 text-right">
                      {editing?.id === user._id ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={editing.role}
                            onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                            className="h-8 rounded-lg border border-slate-200 bg-slate-50 pl-2 pr-8 text-xs text-slate-700 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
                          >
                            {ROLES.map((r) => (
                              <option key={r.id} value={r.id}>{r.label}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => handleRoleChange(user, editing.role)}
                            className="h-8 rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white hover:bg-violet-700 transition"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditing(null)}
                            className="h-8 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition"
                          >
                            <XIcon size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setEditing({ id: user._id, role: user.role })}
                          className="p-1.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition"
                          title="Edit Role"
                        >
                          <Edit size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Role Definitions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ROLES.map((role) => (
              <div key={role.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-start gap-3 mb-2">
                  <Shield size={18} className="text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{role.label}</p>
                    <p className="text-xs text-slate-500">{role.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <User size={14} />
                  <span>Standard platform access</span>
                </div>
              </div>
            ))}
          </div>
        </div>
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
