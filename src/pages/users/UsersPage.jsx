import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  createUser,
  listUsers,
  updateUserRole,
  updateUserStatus,
} from '../../services/userService.js';
import { getCompanies, getBranches } from '../../services/companyService.js';

const ALL_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'FLEET_MANAGER',
  'DRIVER',
  'ACCOUNTANT',
  'MAINTENANCE_STAFF',
  'VIEWER',
];

const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  FLEET_MANAGER: 'Fleet Manager',
  DRIVER: 'Driver',
  ACCOUNTANT: 'Accountant',
  MAINTENANCE_STAFF: 'Maintenance Staff',
  VIEWER: 'Viewer',
};

function getUserId(u) {
  return u?._id || u?.id || '';
}

function isUserActive(u) {
  if (typeof u?.isActive === 'boolean') return u.isActive;
  return String(u?.status || 'active').toUpperCase() === 'ACTIVE';
}

function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function extractList(res, key) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data?.[key])) return res.data[key];
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.[key])) return res[key];
  return [];
}

function formatRefName(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'object') return val.name || fallback;
  return val;
}

export function UsersPage() {
  const { userProfile } = useAuth();
  const toast = useToast();

  const currentUserId = getUserId(userProfile);
  const currentUserRole = String(userProfile?.role || 'VIEWER').toUpperCase();
  const isSuperAdmin = currentUserRole === 'SUPER_ADMIN';

  const assignableRoles = useMemo(
    () => (isSuperAdmin ? ALL_ROLES : ALL_ROLES.filter((r) => r !== 'SUPER_ADMIN')),
    [isSuperAdmin]
  );

  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [busyUserId, setBusyUserId] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createForm, setCreateForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phoneNumber: '',
    role: 'VIEWER',
    companyId: '',
    branchId: '',
  });

  const [roleTargetUser, setRoleTargetUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('VIEWER');
  const [updatingRole, setUpdatingRole] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listUsers({ limit: 100 });
      setUsers(extractList(response, 'users'));
    } catch (err) {
      setError(err?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    getCompanies({ limit: 100 })
      .then((res) => setCompanies(extractList(res, 'companies')))
      .catch(() => {});
    getBranches({ limit: 200 })
      .then((res) => setBranches(extractList(res, 'branches')))
      .catch(() => {});
  }, [fetchUsers]);

  const activeCount = useMemo(() => users.filter(isUserActive).length, [users]);
  const inactiveCount = users.length - activeCount;

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const name = String(u.displayName || u.fullName || '').toLowerCase();
      const email = String(u.email || '').toLowerCase();
      const role = String(u.role || '').toUpperCase();
      const status = isUserActive(u) ? 'ACTIVE' : 'INACTIVE';

      const matchesSearch = !q || name.includes(q) || email.includes(q);
      const matchesRole = roleFilter === 'ALL' || role === roleFilter;
      const matchesStatus = statusFilter === 'ALL' || status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleOpenCreateModal = () => {
    const actorCompanyId = userProfile?.companyId?._id || userProfile?.companyId || '';
    const actorBranchId = userProfile?.branchId?._id || userProfile?.branchId || '';
    setCreateForm({
      fullName: '',
      email: '',
      password: '',
      phoneNumber: '',
      role: 'VIEWER',
      companyId: isSuperAdmin ? companies[0]?._id || companies[0]?.id || '' : actorCompanyId,
      branchId: isSuperAdmin ? '' : actorBranchId,
    });
    setCreateError('');
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!createForm.fullName.trim() || !createForm.email.trim()) {
      setCreateError('Full name and email are required.');
      return;
    }
    if (!createForm.password || createForm.password.length < 6) {
      setCreateError('Password (at least 6 characters) is required.');
      return;
    }
    if (createForm.role !== 'SUPER_ADMIN' && !createForm.companyId) {
      setCreateError('Please select a company for this user.');
      return;
    }

    setCreating(true);
    try {
      await createUser({
        displayName: createForm.fullName.trim(),
        email: createForm.email.trim(),
        role: createForm.role,
        password: createForm.password,
        ...(createForm.phoneNumber.trim() ? { phone: createForm.phoneNumber.trim() } : {}),
        ...(createForm.companyId ? { companyId: createForm.companyId } : {}),
        ...(createForm.branchId ? { branchId: createForm.branchId } : {}),
      });
      toast.success(`User ${createForm.fullName.trim()} created successfully.`);
      setShowCreateModal(false);
      await fetchUsers();
    } catch (err) {
      setCreateError(err?.message || 'Failed to create user.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (target) => {
    const id = getUserId(target);
    if (!id || id === currentUserId) return;
    const nextActive = !isUserActive(target);

    setBusyUserId(id);
    try {
      await updateUserStatus(id, nextActive ? 'active' : 'inactive');
      toast.success(`Account ${nextActive ? 'activated' : 'deactivated'}.`);
      await fetchUsers();
    } catch (err) {
      toast.error(err?.message || 'Failed to update account status.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleUpdateRole = async (e) => {
    e.preventDefault();
    const id = getUserId(roleTargetUser);
    if (!id) return;

    setUpdatingRole(true);
    try {
      await updateUserRole(id, selectedRole);
      toast.success(`Role updated to ${ROLE_LABELS[selectedRole] || selectedRole}.`);
      setRoleTargetUser(null);
      await fetchUsers();
    } catch (err) {
      toast.error(err?.message || 'Failed to update user role.');
    } finally {
      setUpdatingRole(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users & Roles"
        subtitle="Manage team accounts, role assignments, and organization access."
        actions={
          <>
            <button
              type="button"
              onClick={fetchUsers}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4 text-slate-500" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Create User
            </button>
          </>
        }
      />

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Total Users', value: users.length, icon: Users },
          { label: 'Active Accounts', value: activeCount, icon: UserCheck },
          { label: 'Inactive Accounts', value: inactiveCount, icon: UserMinus },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4">
              <div>
                <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{stat.value}</p>
              </div>
              <Icon className="h-4 w-4 text-slate-400" />
            </div>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-slate-500 focus:outline-none"
          >
            <option value="ALL">All Roles</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-slate-500 focus:outline-none"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
            Loading users...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <AlertCircle className="h-5 w-5 text-rose-500" />
            <p className="text-xs font-medium text-slate-900">{error}</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
            <Users className="h-6 w-6 text-slate-300" />
            <p className="text-xs font-semibold text-slate-700">No users found</p>
            <p className="text-xs text-slate-400">Adjust your filters or create a new user.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Company / Branch</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredUsers.map((u) => {
                  const id = getUserId(u);
                  const isSelf = id === currentUserId;
                  const active = isUserActive(u);
                  const role = String(u.role || 'VIEWER').toUpperCase();
                  const name = u.displayName || u.fullName || u.email?.split('@')[0] || 'User';
                  const company = u.companyName || formatRefName(u.companyId, 'Unassigned');
                  const branch = u.branchName || formatRefName(u.branchId, 'Unassigned');

                  return (
                    <tr key={id} className="transition hover:bg-slate-50/80">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
                            {getInitials(name, u.email)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {name}
                              {isSelf && (
                                <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={role} />
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            {company} <span className="text-slate-300">/</span> {branch}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={active ? 'ACTIVE' : 'INACTIVE'} showDot />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => {
                              setRoleTargetUser(u);
                              setSelectedRole(role);
                            }}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Change Role
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || busyUserId === id}
                            onClick={() => handleToggleStatus(u)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              active
                                ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {busyUserId === id ? '...' : active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Create New User</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Creates login credentials and assigns company access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 px-4 py-4">
              {createError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={createForm.fullName}
                    onChange={(e) => setCreateForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="input-field"
                    placeholder="Karthik Rajan"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                    className="input-field"
                    placeholder="user@company.com"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Role</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value }))}
                    className="input-field"
                  >
                    {assignableRoles.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
                  <input
                    type="text"
                    value={createForm.phoneNumber}
                    onChange={(e) => setCreateForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                    className="input-field"
                    placeholder="+91 98765 43210"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Company {createForm.role !== 'SUPER_ADMIN' && '*'}
                  </label>
                  <select
                    value={createForm.companyId}
                    disabled={!isSuperAdmin}
                    onChange={(e) => setCreateForm((p) => ({ ...p, companyId: e.target.value, branchId: '' }))}
                    className="input-field"
                  >
                    <option value="">Select company</option>
                    {companies.map((c) => (
                      <option key={c._id || c.id} value={c._id || c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Branch</label>
                  <select
                    value={createForm.branchId}
                    onChange={(e) => setCreateForm((p) => ({ ...p, branchId: e.target.value }))}
                    className="input-field"
                  >
                    <option value="">All branches</option>
                    {branches
                      .filter((b) => !createForm.companyId || String(b.companyId?._id || b.companyId) === createForm.companyId)
                      .map((b) => (
                        <option key={b._id || b.id} value={b._id || b.id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={createForm.password}
                    onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                    className="input-field"
                    placeholder="Minimum 6 characters"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Role Modal */}
      {roleTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Change User Role</h2>
                <p className="mt-0.5 text-xs text-slate-500">{roleTargetUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setRoleTargetUser(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateRole} className="space-y-4 px-4 py-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Assigned Role</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="input-field"
                >
                  {assignableRoles.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setRoleTargetUser(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={updatingRole} className="btn-primary">
                  {updatingRole && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default UsersPage;
