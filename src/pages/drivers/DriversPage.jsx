import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  IdCard,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { createDriver, getDrivers, updateDriver } from '../../services/driverService.js';

const CAN_MANAGE_ROLES = ['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER'];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'ON_LEAVE', label: 'On leave' },
];

const LICENCE_TYPES = ['HMV', 'LMV', 'MCWG', 'TRANS', 'PSV', 'OTHER'];

const INITIAL_FORM = {
  name: '',
  mobile: '',
  licenceNumber: '',
  licenceType: 'HMV',
  licenceExpiry: '',
  employmentStatus: 'ACTIVE',
  address: '',
  emergencyContact: '',
};

function getDriverList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data?.drivers)) return payload.data.drivers;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.drivers)) return payload.drivers;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

function getLicenceStatus(expiryDate) {
  if (!expiryDate) return { state: 'unknown', label: 'Not set', daysLeft: null };
  const expiry = new Date(expiryDate);
  if (Number.isNaN(expiry.getTime())) return { state: 'unknown', label: 'Invalid date', daysLeft: null };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { state: 'expired', label: `Expired ${Math.abs(diffDays)}d ago`, daysLeft: diffDays };
  }
  if (diffDays === 0) {
    return { state: 'expiring', label: 'Expires today', daysLeft: 0 };
  }
  if (diffDays <= 30) {
    return { state: 'expiring', label: `Expires in ${diffDays}d`, daysLeft: diffDays };
  }
  return { state: 'valid', label: 'Valid', daysLeft: diffDays };
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export default function DriversPage() {
  const { user, profile } = useAuth();
  const toast = useToast();

  const userRole = String(profile?.role || user?.role || '').toUpperCase();
  const canManage = CAN_MANAGE_ROLES.includes(userRole);

  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const fetchDrivers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.employmentStatus = statusFilter;
      const payload = await getDrivers(params);
      setDrivers(getDriverList(payload));
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || 'Failed to load drivers.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const filteredDrivers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return drivers.filter((driver) => {
      const name = String(driver.name || driver.fullName || '').toLowerCase();
      const mobile = String(driver.mobileNumber || driver.mobile || driver.phone || '').toLowerCase();
      const licenceNumber = String(driver.licenceNumber || driver.licenseNumber || '').toLowerCase();
      const status = String(driver.employmentStatus || driver.status || '').toUpperCase();

      const matchesQuery =
        !query || name.includes(query) || mobile.includes(query) || licenceNumber.includes(query);
      const matchesStatus = !statusFilter || status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [drivers, search, statusFilter]);

  const licenceAlertCount = useMemo(() => {
    return drivers.filter((driver) => {
      const { state } = getLicenceStatus(driver.licenceExpiryDate || driver.licenceExpiry || driver.licenseExpiry);
      return state === 'expired' || state === 'expiring';
    }).length;
  }, [drivers]);

  function openCreateModal() {
    setEditingDriver(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEditModal(driver) {
    setEditingDriver(driver);
    setForm({
      name: driver.name || driver.fullName || '',
      mobile: driver.mobileNumber || driver.mobile || driver.phone || '',
      licenceNumber: driver.licenceNumber || driver.licenseNumber || '',
      licenceType: driver.licenceType || driver.licenseType || 'HMV',
      licenceExpiry: toDateInputValue(driver.licenceExpiryDate || driver.licenceExpiry || driver.licenseExpiry),
      employmentStatus: String(driver.employmentStatus || driver.status || 'ACTIVE').toUpperCase(),
      address: driver.address || '',
      emergencyContact:
        typeof driver.emergencyContact === 'object'
          ? driver.emergencyContact?.phone || driver.emergencyContact?.name || ''
          : driver.emergencyContact || '',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setModalOpen(false);
    setEditingDriver(null);
    setFormErrors({});
  }

  function validateForm() {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Driver name is required.';
    if (!form.mobile.trim()) {
      nextErrors.mobile = 'Mobile number is required.';
    } else if (!/^[0-9+\-\s()]{7,20}$/.test(form.mobile.trim())) {
      nextErrors.mobile = 'Enter a valid mobile number.';
    }
    if (!form.licenceNumber.trim()) nextErrors.licenceNumber = 'Licence number is required.';
    if (!form.licenceType.trim()) nextErrors.licenceType = 'Licence type is required.';
    if (!form.licenceExpiry) nextErrors.licenceExpiry = 'Licence expiry date is required.';
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    const payload = {
      fullName: form.name.trim(),
      mobileNumber: form.mobile.trim(),
      licenceNumber: form.licenceNumber.trim(),
      licenceType: form.licenceType,
      licenceExpiryDate: form.licenceExpiry,
      employmentStatus: form.employmentStatus,
      ...(form.address.trim() ? { address: form.address.trim() } : {}),
      ...(form.emergencyContact.trim()
        ? { emergencyContact: { phone: form.emergencyContact.trim() } }
        : {}),
    };

    try {
      if (editingDriver) {
        const driverId = editingDriver.id || editingDriver._id;
        await updateDriver(driverId, payload);
        toast.success('Driver updated successfully.');
      } else {
        await createDriver(payload);
        toast.success('Driver added successfully.');
      }
      setModalOpen(false);
      setEditingDriver(null);
      await fetchDrivers();
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || 'Failed to save driver.';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Drivers</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage driver profiles, employment status, and licence compliance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchDrivers}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {canManage ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Driver
            </button>
          ) : null}
        </div>
      </div>

      {licenceAlertCount > 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-sm">
            <span className="font-semibold">
              {licenceAlertCount} {licenceAlertCount === 1 ? 'driver licence requires' : 'driver licences require'} attention.
            </span>{' '}
            Licences that are expired or expiring within 30 days are highlighted below.
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, mobile, or licence number..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by employment status"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
              {filteredDrivers.length} {filteredDrivers.length === 1 ? 'driver' : 'drivers'}
            </span>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner centered label="Loading drivers..." />
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-3 p-10 text-center">
            <AlertTriangle className="h-8 w-8 text-rose-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Unable to load drivers</p>
              <p className="mt-1 text-sm text-slate-600">{error}</p>
            </div>
            <button
              type="button"
              onClick={fetchDrivers}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Try again
            </button>
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-12 text-center">
            <UserCheck className="h-10 w-10 text-slate-300" />
            <p className="text-sm font-semibold text-slate-900">No drivers found</p>
            <p className="max-w-sm text-sm text-slate-500">
              {search || statusFilter
                ? 'Try adjusting your search or status filter.'
                : canManage
                  ? 'Get started by adding your first driver.'
                  : 'No drivers have been added yet.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 sm:px-6">Driver</th>
                  <th className="px-4 py-3 sm:px-6">Mobile</th>
                  <th className="px-4 py-3 sm:px-6">Licence</th>
                  <th className="px-4 py-3 sm:px-6">Licence Expiry</th>
                  <th className="px-4 py-3 sm:px-6">Status</th>
                  {canManage ? <th className="px-4 py-3 text-right sm:px-6">Actions</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredDrivers.map((driver) => {
                  const id = driver.id || driver._id;
                  const name = driver.name || driver.fullName || 'Unnamed Driver';
                  const mobile = driver.mobileNumber || driver.mobile || driver.phone || '—';
                  const licenceNumber = driver.licenceNumber || driver.licenseNumber || '—';
                  const licenceType = driver.licenceType || driver.licenseType || '';
                  const licenceExpiry = driver.licenceExpiryDate || driver.licenceExpiry || driver.licenseExpiry;
                  const status = driver.employmentStatus || driver.status || 'INACTIVE';
                  const licenceState = getLicenceStatus(licenceExpiry);

                  const rowClass =
                    licenceState.state === 'expired'
                      ? 'bg-rose-50/40 hover:bg-rose-50/70'
                      : licenceState.state === 'expiring'
                        ? 'bg-amber-50/40 hover:bg-amber-50/70'
                        : 'hover:bg-slate-50/80';

                  return (
                    <tr key={id} className={`transition-colors ${rowClass}`}>
                      <td className="px-4 py-3.5 sm:px-6">
                        <div className="font-medium text-slate-900">{name}</div>
                        {driver.emergencyContact && (typeof driver.emergencyContact === 'string' || driver.emergencyContact?.phone || driver.emergencyContact?.name) ? (
                          <div className="mt-0.5 text-xs text-slate-500">
                            Emergency: {typeof driver.emergencyContact === 'object'
                              ? [driver.emergencyContact.name, driver.emergencyContact.phone].filter(Boolean).join(' · ')
                              : driver.emergencyContact}
                          </div>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700 sm:px-6">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {mobile}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <div className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                          <IdCard className="h-3.5 w-3.5 text-slate-400" />
                          {licenceNumber}
                        </div>
                        {licenceType ? (
                          <div className="mt-0.5 text-xs text-slate-500">Type: {licenceType}</div>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <div
                          className={`font-medium ${
                            licenceState.state === 'expired'
                              ? 'text-rose-700'
                              : licenceState.state === 'expiring'
                                ? 'text-amber-700'
                                : 'text-slate-700'
                          }`}
                        >
                          {formatDate(licenceExpiry)}
                        </div>
                        {licenceState.state === 'expired' ? (
                          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">
                            <AlertTriangle className="h-3 w-3" />
                            {licenceState.label}
                          </span>
                        ) : licenceState.state === 'expiring' ? (
                          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                            <AlertTriangle className="h-3 w-3" />
                            {licenceState.label}
                          </span>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <StatusBadge status={status} showDot />
                      </td>
                      {canManage ? (
                        <td className="whitespace-nowrap px-4 py-3.5 text-right sm:px-6">
                          <button
                            type="button"
                            onClick={() => openEditModal(driver)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-indigo-600"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="driver-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 id="driver-modal-title" className="text-lg font-semibold text-slate-900">
                {editingDriver ? 'Edit Driver' : 'Add Driver'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="driver-name" className="mb-1 block text-sm font-medium text-slate-700">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="driver-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                      formErrors.name
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                    placeholder="e.g. Rajesh Kumar"
                  />
                  {formErrors.name ? (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="driver-mobile" className="mb-1 block text-sm font-medium text-slate-700">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="driver-mobile"
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm((prev) => ({ ...prev, mobile: e.target.value }))}
                    className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                      formErrors.mobile
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                    placeholder="+91 98765 43210"
                  />
                  {formErrors.mobile ? (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.mobile}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="driver-status" className="mb-1 block text-sm font-medium text-slate-700">
                    Employment Status
                  </label>
                  <select
                    id="driver-status"
                    value={form.employmentStatus}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, employmentStatus: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="ON_LEAVE">On leave</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="driver-licence-no" className="mb-1 block text-sm font-medium text-slate-700">
                    Licence Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="driver-licence-no"
                    type="text"
                    value={form.licenceNumber}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, licenceNumber: e.target.value }))
                    }
                    className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                      formErrors.licenceNumber
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                    placeholder="DL-1420110012345"
                  />
                  {formErrors.licenceNumber ? (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.licenceNumber}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="driver-licence-type" className="mb-1 block text-sm font-medium text-slate-700">
                    Licence Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="driver-licence-type"
                    value={form.licenceType}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, licenceType: e.target.value }))
                    }
                    className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                      formErrors.licenceType
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                  >
                    {LICENCE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  {formErrors.licenceType ? (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.licenceType}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="driver-licence-expiry" className="mb-1 block text-sm font-medium text-slate-700">
                    Licence Expiry <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="driver-licence-expiry"
                    type="date"
                    value={form.licenceExpiry}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, licenceExpiry: e.target.value }))
                    }
                    className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                      formErrors.licenceExpiry
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                  />
                  {formErrors.licenceExpiry ? (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.licenceExpiry}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="driver-emergency" className="mb-1 block text-sm font-medium text-slate-700">
                    Emergency Contact
                  </label>
                  <input
                    id="driver-emergency"
                    type="tel"
                    value={form.emergencyContact}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, emergencyContact: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Optional"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="driver-address" className="mb-1 block text-sm font-medium text-slate-700">
                    Address
                  </label>
                  <input
                    id="driver-address"
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Optional residential address"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? <LoadingSpinner size="sm" /> : null}
                  {editingDriver ? 'Save Changes' : 'Create Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
