import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  GitBranch,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  createBranch,
  createCompany,
  getBranches,
  getCompanies,
  updateBranch,
  updateCompany,
} from '../../services/companyService.js';

const EMPTY_COMPANY_FORM = {
  name: '',
  code: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  country: '',
  taxId: '',
  status: 'ACTIVE',
};

const EMPTY_BRANCH_FORM = {
  companyId: '',
  name: '',
  code: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  country: '',
  status: 'ACTIVE',
};

function extractList(payload, key) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.[key])) return payload[key];
  return [];
}

function formatLocation(item) {
  if (item?.address && typeof item.address === 'object') {
    return [item.address.street, item.address.city, item.address.country].filter(Boolean).join(', ');
  }
  return [item?.address, item?.city, item?.country].filter(Boolean).join(', ');
}

function getInitials(name) {
  const parts = String(name || 'C').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name || 'C').slice(0, 2).toUpperCase();
}

function Modal({ isOpen, title, subtitle, onClose, children }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-lg">
        <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto px-4 py-4">{children}</div>
      </div>
    </div>
  );
}

export function CompaniesPage() {
  const { userProfile } = useAuth();
  const toast = useToast();

  const userRole = String(userProfile?.role || '').toUpperCase();
  const isSuperAdmin = userRole === 'SUPER_ADMIN';
  const canManageBranches = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';

  const [activeTab, setActiveTab] = useState('companies');
  const [searchQuery, setSearchQuery] = useState('');

  const [companies, setCompanies] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [companiesError, setCompaniesError] = useState('');

  const [branches, setBranches] = useState([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [branchesError, setBranchesError] = useState('');

  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [companyForm, setCompanyForm] = useState(EMPTY_COMPANY_FORM);
  const [savingCompany, setSavingCompany] = useState(false);

  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [branchForm, setBranchForm] = useState(EMPTY_BRANCH_FORM);
  const [savingBranch, setSavingBranch] = useState(false);

  const loadCompanies = useCallback(async () => {
    setCompaniesLoading(true);
    setCompaniesError('');
    try {
      const res = await getCompanies({ limit: 100 });
      setCompanies(extractList(res, 'companies'));
    } catch (err) {
      setCompaniesError(err.message || 'Failed to load companies.');
    } finally {
      setCompaniesLoading(false);
    }
  }, []);

  const loadBranches = useCallback(async () => {
    setBranchesLoading(true);
    setBranchesError('');
    try {
      const res = await getBranches({ limit: 200 });
      setBranches(extractList(res, 'branches'));
    } catch (err) {
      setBranchesError(err.message || 'Failed to load branches.');
    } finally {
      setBranchesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanies();
    loadBranches();
  }, [loadCompanies, loadBranches]);

  const companyMap = useMemo(() => {
    const map = new Map();
    companies.forEach((c) => map.set(String(c._id || c.id), c.name));
    return map;
  }, [companies]);

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) =>
      [c.name, c.code, c.email, formatLocation(c)].some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [companies, searchQuery]);

  const filteredBranches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter((b) =>
      [b.name, b.code, b.email, formatLocation(b)].some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [branches, searchQuery]);

  const activeCompanyCount = useMemo(
    () => companies.filter((c) => c.isActive !== false && c.status !== 'INACTIVE').length,
    [companies]
  );

  const openCreateCompanyModal = () => {
    setEditingCompany(null);
    setCompanyForm(EMPTY_COMPANY_FORM);
    setCompanyModalOpen(true);
  };

  const openEditCompanyModal = (company) => {
    setEditingCompany(company);
    setCompanyForm({
      name: company.name || '',
      code: company.code || '',
      email: company.email || '',
      phone: company.phone || '',
      address: typeof company.address === 'object' ? company.address?.street || '' : company.address || '',
      city: (typeof company.address === 'object' ? company.address?.city : '') || company.city || '',
      country: (typeof company.address === 'object' ? company.address?.country : '') || company.country || '',
      taxId: company.taxId || '',
      status: company.isActive === false ? 'INACTIVE' : company.status || 'ACTIVE',
    });
    setCompanyModalOpen(true);
  };

  const handleSaveCompany = async (event) => {
    event.preventDefault();
    if (!companyForm.name.trim()) {
      toast.error('Company name is required.');
      return;
    }

    setSavingCompany(true);
    try {
      const autoCode =
        companyForm.code.trim() ||
        companyForm.name.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase() ||
        'COMP';

      const payload = {
        name: companyForm.name.trim(),
        code: autoCode,
        email: companyForm.email.trim() || undefined,
        phone: companyForm.phone.trim() || undefined,
        address: {
          street: companyForm.address.trim() || undefined,
          city: companyForm.city.trim() || undefined,
          country: companyForm.country.trim() || undefined,
        },
        taxId: companyForm.taxId.trim() || undefined,
        isActive: companyForm.status !== 'INACTIVE',
      };

      if (editingCompany) {
        await updateCompany(editingCompany.id || editingCompany._id, payload);
        toast.success('Company updated successfully.');
      } else {
        await createCompany(payload);
        toast.success('Company created successfully.');
      }

      setCompanyModalOpen(false);
      await loadCompanies();
    } catch (err) {
      toast.error(err.message || 'Could not save company.');
    } finally {
      setSavingCompany(false);
    }
  };

  const openCreateBranchModal = () => {
    setEditingBranch(null);
    setBranchForm({
      ...EMPTY_BRANCH_FORM,
      companyId: companies[0]?.id || companies[0]?._id || '',
    });
    setBranchModalOpen(true);
  };

  const openEditBranchModal = (branch) => {
    setEditingBranch(branch);
    setBranchForm({
      companyId: branch.companyId?._id || branch.companyId || branch.company?.id || branch.company?._id || '',
      name: branch.name || '',
      code: branch.code || '',
      email: branch.email || '',
      phone: branch.phone || '',
      address: typeof branch.address === 'object' ? branch.address?.street || '' : branch.address || '',
      city: (typeof branch.address === 'object' ? branch.address?.city : '') || branch.city || '',
      country: (typeof branch.address === 'object' ? branch.address?.country : '') || branch.country || '',
      status: branch.isActive === false ? 'INACTIVE' : branch.status || 'ACTIVE',
    });
    setBranchModalOpen(true);
  };

  const handleSaveBranch = async (event) => {
    event.preventDefault();
    if (!branchForm.name.trim()) {
      toast.error('Branch name is required.');
      return;
    }

    setSavingBranch(true);
    try {
      const autoCode =
        branchForm.code.trim() ||
        branchForm.name.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase() ||
        'BR';

      const payload = {
        companyId: branchForm.companyId || undefined,
        name: branchForm.name.trim(),
        code: autoCode,
        email: branchForm.email.trim() || undefined,
        phone: branchForm.phone.trim() || undefined,
        address: {
          street: branchForm.address.trim() || undefined,
          city: branchForm.city.trim() || undefined,
          country: branchForm.country.trim() || undefined,
        },
        isActive: branchForm.status !== 'INACTIVE',
      };

      if (editingBranch) {
        await updateBranch(editingBranch.id || editingBranch._id, payload);
        toast.success('Branch updated successfully.');
      } else {
        await createBranch(payload);
        toast.success('Branch created successfully.');
      }

      setBranchModalOpen(false);
      await loadBranches();
    } catch (err) {
      toast.error(err.message || 'Could not save branch.');
    } finally {
      setSavingBranch(false);
    }
  };

  const handleRefresh = () => {
    loadCompanies();
    loadBranches();
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Companies & Branches"
        subtitle="Manage tenant organizations, branch offices, and contact directories."
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4 text-slate-500" />
              Refresh
            </button>
            {activeTab === 'companies' && isSuperAdmin && (
              <button
                type="button"
                onClick={openCreateCompanyModal}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Add Company
              </button>
            )}
            {activeTab === 'branches' && canManageBranches && (
              <button
                type="button"
                onClick={openCreateBranchModal}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Add Branch
              </button>
            )}
          </>
        }
      />

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Total Companies', value: companies.length, icon: Building2 },
          { label: 'Active Companies', value: activeCompanyCount, icon: Building2 },
          { label: 'Total Branches', value: branches.length, icon: GitBranch },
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

      {/* Tabs + Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab('companies')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === 'companies' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Companies
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
              {companies.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('branches')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === 'branches' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GitBranch className="h-4 w-4" />
            Branches
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
              {branches.length}
            </span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeTab}...`}
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </div>
      </div>

      {/* Table Card */}
      {activeTab === 'companies' ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {companiesLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
              Loading companies...
            </div>
          ) : companiesError ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <AlertCircle className="h-5 w-5 text-rose-500" />
              <p className="text-xs font-medium text-slate-900">{companiesError}</p>
            </div>
          ) : filteredCompanies.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
              <Building2 className="h-6 w-6 text-slate-300" />
              <p className="text-xs font-semibold text-slate-700">No companies found</p>
              <p className="text-xs text-slate-400">Create your first company to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Company</th>
                    <th className="px-4 py-2.5">Contact</th>
                    <th className="px-4 py-2.5">Location</th>
                    <th className="px-4 py-2.5">Status</th>
                    {isSuperAdmin && <th className="px-4 py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredCompanies.map((company) => {
                    const id = company.id || company._id;
                    const location = formatLocation(company);
                    const status = company.isActive === false ? 'INACTIVE' : company.status || 'ACTIVE';
                    return (
                      <tr key={id} className="transition hover:bg-slate-50/80">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
                              {getInitials(company.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900">{company.name}</p>
                              <span className="font-mono text-[11px] text-slate-500">
                                {company.code || '—'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          <div className="space-y-0.5">
                            {company.email && (
                              <div className="flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 text-slate-400" />
                                {company.email}
                              </div>
                            )}
                            {company.phone && (
                              <div className="flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 text-slate-400" />
                                {company.phone}
                              </div>
                            )}
                            {!company.email && !company.phone && <span className="text-slate-400">No contact</span>}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {location ? (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="max-w-xs truncate">{location}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400">Not provided</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={status} showDot />
                        </td>
                        {isSuperAdmin && (
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => openEditCompanyModal(company)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {branchesLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
              Loading branches...
            </div>
          ) : branchesError ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <AlertCircle className="h-5 w-5 text-rose-500" />
              <p className="text-xs font-medium text-slate-900">{branchesError}</p>
            </div>
          ) : filteredBranches.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
              <GitBranch className="h-6 w-6 text-slate-300" />
              <p className="text-xs font-semibold text-slate-700">No branches found</p>
              <p className="text-xs text-slate-400">Add a branch office under your company.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Branch</th>
                    <th className="px-4 py-2.5">Company</th>
                    <th className="px-4 py-2.5">Contact</th>
                    <th className="px-4 py-2.5">Location</th>
                    <th className="px-4 py-2.5">Status</th>
                    {canManageBranches && <th className="px-4 py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredBranches.map((branch) => {
                    const id = branch.id || branch._id;
                    const location = formatLocation(branch);
                    const status = branch.isActive === false ? 'INACTIVE' : branch.status || 'ACTIVE';
                    const compName =
                      branch.companyId?.name ||
                      companyMap.get(String(branch.companyId)) ||
                      '—';
                    return (
                      <tr key={id} className="transition hover:bg-slate-50/80">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-500">
                              <GitBranch className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900">{branch.name}</p>
                              <span className="font-mono text-[11px] text-slate-500">
                                {branch.code || '—'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-xs font-medium text-slate-700">{compName}</td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          <div className="space-y-0.5">
                            {branch.email && (
                              <div className="flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 text-slate-400" />
                                {branch.email}
                              </div>
                            )}
                            {branch.phone && (
                              <div className="flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 text-slate-400" />
                                {branch.phone}
                              </div>
                            )}
                            {!branch.email && !branch.phone && <span className="text-slate-400">No contact</span>}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {location ? (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="max-w-xs truncate">{location}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400">Not provided</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={status} showDot />
                        </td>
                        {canManageBranches && (
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => openEditBranchModal(branch)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Company Modal */}
      <Modal
        isOpen={companyModalOpen}
        title={editingCompany ? 'Edit Company' : 'Add Company'}
        subtitle="Provide organization details and primary contact information."
        onClose={() => setCompanyModalOpen(false)}
      >
        <form onSubmit={handleSaveCompany} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Company Name *</label>
              <input
                type="text"
                required
                value={companyForm.name}
                onChange={(e) => setCompanyForm((p) => ({ ...p, name: e.target.value }))}
                className="input-field"
                placeholder="FleetFlow Logistics"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Company Code</label>
              <input
                type="text"
                value={companyForm.code}
                onChange={(e) => setCompanyForm((p) => ({ ...p, code: e.target.value }))}
                className="input-field"
                placeholder="Auto-generated if blank"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={companyForm.email}
                onChange={(e) => setCompanyForm((p) => ({ ...p, email: e.target.value }))}
                className="input-field"
                placeholder="contact@company.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={companyForm.phone}
                onChange={(e) => setCompanyForm((p) => ({ ...p, phone: e.target.value }))}
                className="input-field"
                placeholder="+91 98765 43210"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Street Address</label>
              <input
                type="text"
                value={companyForm.address}
                onChange={(e) => setCompanyForm((p) => ({ ...p, address: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
              <input
                type="text"
                value={companyForm.city}
                onChange={(e) => setCompanyForm((p) => ({ ...p, city: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Country</label>
              <input
                type="text"
                value={companyForm.country}
                onChange={(e) => setCompanyForm((p) => ({ ...p, country: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Tax ID / GST</label>
              <input
                type="text"
                value={companyForm.taxId}
                onChange={(e) => setCompanyForm((p) => ({ ...p, taxId: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
              <select
                value={companyForm.status}
                onChange={(e) => setCompanyForm((p) => ({ ...p, status: e.target.value }))}
                className="input-field"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setCompanyModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingCompany} className="btn-primary">
              {savingCompany && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingCompany ? 'Save Changes' : 'Create Company'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Branch Modal */}
      <Modal
        isOpen={branchModalOpen}
        title={editingBranch ? 'Edit Branch' : 'Add Branch'}
        subtitle="Configure branch office details under an organization."
        onClose={() => setBranchModalOpen(false)}
      >
        <form onSubmit={handleSaveBranch} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {isSuperAdmin && (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Company *</label>
                <select
                  required
                  value={branchForm.companyId}
                  onChange={(e) => setBranchForm((p) => ({ ...p, companyId: e.target.value }))}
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
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Branch Name *</label>
              <input
                type="text"
                required
                value={branchForm.name}
                onChange={(e) => setBranchForm((p) => ({ ...p, name: e.target.value }))}
                className="input-field"
                placeholder="Headquarters"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Branch Code</label>
              <input
                type="text"
                value={branchForm.code}
                onChange={(e) => setBranchForm((p) => ({ ...p, code: e.target.value }))}
                className="input-field"
                placeholder="Auto-generated if blank"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={branchForm.email}
                onChange={(e) => setBranchForm((p) => ({ ...p, email: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={branchForm.phone}
                onChange={(e) => setBranchForm((p) => ({ ...p, phone: e.target.value }))}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Street Address</label>
              <input
                type="text"
                value={branchForm.address}
                onChange={(e) => setBranchForm((p) => ({ ...p, address: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
              <input
                type="text"
                value={branchForm.city}
                onChange={(e) => setBranchForm((p) => ({ ...p, city: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Country</label>
              <input
                type="text"
                value={branchForm.country}
                onChange={(e) => setBranchForm((p) => ({ ...p, country: e.target.value }))}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
              <select
                value={branchForm.status}
                onChange={(e) => setBranchForm((p) => ({ ...p, status: e.target.value }))}
                className="input-field"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setBranchModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingBranch} className="btn-primary">
              {savingBranch && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingBranch ? 'Save Changes' : 'Create Branch'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default CompaniesPage;
