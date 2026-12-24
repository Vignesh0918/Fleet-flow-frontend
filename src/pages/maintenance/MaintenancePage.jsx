import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import {
  createMaintenance,
  getMaintenanceRecords,
  updateMaintenance,
} from '../../services/maintenanceService.js';
import { getVehicles } from '../../services/vehicleService.js';

const STATUS_FILTERS = ['ALL', 'REQUESTED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const SERVICE_TYPES = ['Preventive', 'Repair', 'Inspection', 'Electrical', 'Tire', 'Bodywork', 'Other'];
const MANAGE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'MAINTENANCE_STAFF']);

const EMPTY_FORM = {
  vehicleId: '',
  issueDescription: '',
  serviceType: 'Preventive',
  serviceProvider: '',
  serviceDate: '',
  nextServiceDate: '',
  partsCost: '0',
  labourCost: '0',
  maintenanceStatus: 'REQUESTED',
  notes: '',
};

function extractList(res, key) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data?.[key])) return res.data[key];
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.[key])) return res[key];
  return [];
}

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function MaintenancePage() {
  const { userProfile } = useAuth();
  const toast = useToast();

  const role = String(userProfile?.role || '').toUpperCase();
  const canManage = MANAGE_ROLES.has(role);

  const [records, setRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMaintenanceRecords({ limit: 200 });
      setRecords(extractList(res, 'maintenanceRecords'));
    } catch (err) {
      setError(err?.message || 'Unable to load maintenance records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
    getVehicles({ limit: 200 })
      .then((res) => setVehicles(extractList(res, 'vehicles')))
      .catch(() => {});
  }, [loadRecords]);

  const vehicleMap = useMemo(() => {
    const m = new Map();
    vehicles.forEach((v) => m.set(String(v._id || v.id), v));
    return m;
  }, [vehicles]);

  const counts = useMemo(() => {
    const c = { total: records.length, inProgress: 0, completed: 0, totalCost: 0 };
    records.forEach((r) => {
      const st = String(r.maintenanceStatus || '').toUpperCase();
      if (st === 'IN_PROGRESS') c.inProgress += 1;
      else if (st === 'COMPLETED') c.completed += 1;
      c.totalCost += Number(r.totalCost || 0);
    });
    return c;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      const st = String(r.maintenanceStatus || '').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      const vObj = typeof r.vehicleId === 'object' ? r.vehicleId : vehicleMap.get(String(r.vehicleId));
      return [r.issueDescription, r.serviceType, r.serviceProvider, vObj?.registrationNumber]
        .some((val) => String(val || '').toLowerCase().includes(q));
    });
  }, [records, statusFilter, searchQuery, vehicleMap]);

  const previewTotal = (Number(form.partsCost) || 0) + (Number(form.labourCost) || 0);

  const openCreateModal = () => {
    setEditingRecord(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (r) => {
    setEditingRecord(r);
    setForm({
      vehicleId: r.vehicleId?._id || r.vehicleId || '',
      issueDescription: r.issueDescription || '',
      serviceType: r.serviceType || 'Preventive',
      serviceProvider: r.serviceProvider || '',
      serviceDate: r.serviceDate ? String(r.serviceDate).slice(0, 10) : '',
      nextServiceDate: r.nextServiceDate ? String(r.nextServiceDate).slice(0, 10) : '',
      partsCost: String(r.partsCost ?? 0),
      labourCost: String(r.labourCost ?? 0),
      maintenanceStatus: String(r.maintenanceStatus || 'REQUESTED').toUpperCase(),
      notes: r.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.vehicleId || !form.issueDescription.trim()) {
      toast.error('Vehicle and issue description are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        vehicleId: form.vehicleId,
        issueDescription: form.issueDescription.trim(),
        serviceType: form.serviceType,
        serviceProvider: form.serviceProvider.trim() || undefined,
        serviceDate: form.serviceDate || undefined,
        nextServiceDate: form.nextServiceDate || undefined,
        partsCost: Number(form.partsCost) || 0,
        labourCost: Number(form.labourCost) || 0,
        maintenanceStatus: form.maintenanceStatus,
        notes: form.notes.trim() || undefined,
      };

      if (editingRecord) {
        await updateMaintenance(editingRecord._id || editingRecord.id, payload);
        toast.success('Maintenance record updated.');
      } else {
        await createMaintenance(payload);
        toast.success('Maintenance request created.');
      }
      setModalOpen(false);
      await loadRecords();
    } catch (err) {
      toast.error(err?.message || 'Failed to save maintenance record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Maintenance"
        subtitle="Track service requests, workshop progress, parts and labour expenses."
        actions={
          <>
            <button
              type="button"
              onClick={loadRecords}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              New Request
            </button>
          </>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Requests', value: counts.total, icon: ClipboardList, tone: 'bg-slate-100 text-slate-600' },
          { label: 'In Progress', value: counts.inProgress, icon: Wrench, tone: 'bg-amber-50 text-amber-600' },
          { label: 'Completed', value: counts.completed, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Total Spend', value: `₹${counts.totalCost.toLocaleString()}`, icon: IndianRupee, tone: 'bg-sky-50 text-sky-600' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{stat.label}</p>
                <p className="mt-0.5 text-2xl font-semibold tabular-nums text-slate-900">{stat.value}</p>
              </div>
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${stat.tone}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1 rounded-md bg-slate-100 p-0.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === st ? 'bg-white text-slate-900 border border-slate-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search issue, vehicle, provider..."
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
            Loading maintenance records...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center">
            <AlertCircle className="h-6 w-6 text-rose-500" />
            <p className="text-xs font-medium text-slate-900">{error}</p>
            <button type="button" onClick={loadRecords} className="btn-secondary">
              Try Again
            </button>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
            <Wrench className="h-7 w-7 text-slate-300" />
            <p className="text-xs font-semibold text-slate-700">No maintenance records found</p>
            <p className="text-xs text-slate-400">Create a service request to start tracking.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Vehicle / Issue</th>
                  <th className="px-4 py-2.5">Service</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Cost Breakdown</th>
                  <th className="px-4 py-2.5">Status</th>
                  {canManage && <th className="px-4 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredRecords.map((r) => {
                  const id = r._id || r.id;
                  const status = String(r.maintenanceStatus || 'REQUESTED').toUpperCase();
                  const vObj = typeof r.vehicleId === 'object' ? r.vehicleId : vehicleMap.get(String(r.vehicleId));

                  return (
                    <tr key={id} className="transition hover:bg-slate-50/80">
                      <td className="px-4 py-2.5">
                        <div className="flex items-start gap-2">
                          <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <div>
                            <span className="inline-block rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                              {vObj?.registrationNumber || '—'}
                            </span>
                            <p className="mt-0.5 max-w-xs text-xs text-slate-700">
                              {r.issueDescription}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        <p className="font-medium text-slate-800">{r.serviceType || '—'}</p>
                        <p className="text-slate-500">{r.serviceProvider || 'Internal'}</p>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">{formatDate(r.serviceDate)}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        <p className="font-semibold text-slate-900">
                          ₹{Number(r.totalCost || 0).toLocaleString()}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Parts ₹{Number(r.partsCost || 0).toLocaleString()} · Labour ₹{Number(r.labourCost || 0).toLocaleString()}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={status} showDot />
                      </td>
                      {canManage && (
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3 w-3" />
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="page-enter w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {editingRecord ? 'Edit Maintenance Record' : 'New Maintenance Request'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">Log vehicle issues, service details, and costs.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 px-4 py-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Vehicle *</label>
                  <select
                    required
                    value={form.vehicleId}
                    onChange={(e) => setForm((p) => ({ ...p, vehicleId: e.target.value }))}
                    className="input-field"
                  >
                    <option value="">Select vehicle</option>
                    {vehicles.map((v) => (
                      <option key={v._id || v.id} value={v._id || v.id}>
                        {v.registrationNumber} — {v.brand} {v.model}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Service Type</label>
                  <select
                    value={form.serviceType}
                    onChange={(e) => setForm((p) => ({ ...p, serviceType: e.target.value }))}
                    className="input-field"
                  >
                    {SERVICE_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Issue Description *</label>
                  <input
                    type="text"
                    required
                    value={form.issueDescription}
                    onChange={(e) => setForm((p) => ({ ...p, issueDescription: e.target.value }))}
                    className="input-field"
                    placeholder="Brake pad replacement..."
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Service Provider</label>
                  <input
                    type="text"
                    value={form.serviceProvider}
                    onChange={(e) => setForm((p) => ({ ...p, serviceProvider: e.target.value }))}
                    className="input-field"
                    placeholder="Authorized workshop"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
                  <select
                    value={form.maintenanceStatus}
                    onChange={(e) => setForm((p) => ({ ...p, maintenanceStatus: e.target.value }))}
                    className="input-field"
                  >
                    {STATUS_FILTERS.filter((s) => s !== 'ALL').map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Service Date</label>
                  <input
                    type="date"
                    value={form.serviceDate}
                    onChange={(e) => setForm((p) => ({ ...p, serviceDate: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Next Service Date</label>
                  <input
                    type="date"
                    value={form.nextServiceDate}
                    onChange={(e) => setForm((p) => ({ ...p, nextServiceDate: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Parts Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.partsCost}
                    onChange={(e) => setForm((p) => ({ ...p, partsCost: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Labour Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.labourCost}
                    onChange={(e) => setForm((p) => ({ ...p, labourCost: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className="font-medium text-slate-700">Estimated Total Cost</span>
                <span className="font-mono text-sm font-semibold text-slate-900">
                  ₹{previewTotal.toLocaleString()}
                </span>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingRecord ? 'Save Changes' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MaintenancePage;
