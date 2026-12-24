import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Fuel,
  Gauge,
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
  createVehicle,
  deactivateVehicle,
  getVehicles,
  updateVehicle,
} from '../../services/vehicleService.js';

const STATUS_FILTERS = ['ALL', 'AVAILABLE', 'IN_USE', 'MAINTENANCE', 'INACTIVE'];
const FUEL_TYPES = ['Diesel', 'Petrol', 'Electric', 'CNG', 'Hybrid'];
const VEHICLE_TYPES = ['Truck', 'Van', 'SUV', 'Sedan', 'Pickup', 'Bus', 'Other'];
const MANAGE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER']);

const EMPTY_FORM = {
  registrationNumber: '',
  vehicleType: 'Truck',
  brand: '',
  model: '',
  manufacturingYear: '',
  fuelType: 'Diesel',
  currentOdometer: '0',
  vehicleStatus: 'AVAILABLE',
  description: '',
};

function extractList(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data?.vehicles)) return res.data.vehicles;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.vehicles)) return res.vehicles;
  return [];
}

export function VehiclesPage() {
  const { userProfile } = useAuth();
  const toast = useToast();

  const canManage = MANAGE_ROLES.has(String(userProfile?.role || '').toUpperCase());

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getVehicles({ limit: 200 });
      setVehicles(extractList(res));
    } catch (err) {
      setError(err?.message || 'Unable to load vehicles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const counts = useMemo(() => {
    const c = { total: vehicles.length, available: 0, inUse: 0, maintenance: 0 };
    vehicles.forEach((v) => {
      const st = String(v.vehicleStatus || v.status || '').toUpperCase();
      if (st === 'AVAILABLE') c.available += 1;
      else if (st === 'IN_USE') c.inUse += 1;
      else if (st === 'MAINTENANCE') c.maintenance += 1;
    });
    return c;
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      const st = String(v.vehicleStatus || v.status || '').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return [v.registrationNumber, v.brand, v.model, v.vehicleType, v.fuelType]
        .some((val) => String(val || '').toLowerCase().includes(q));
    });
  }, [vehicles, statusFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingVehicle(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (v) => {
    setEditingVehicle(v);
    setForm({
      registrationNumber: v.registrationNumber || '',
      vehicleType: v.vehicleType || 'Truck',
      brand: v.brand || '',
      model: v.model || '',
      manufacturingYear: v.manufacturingYear ? String(v.manufacturingYear) : '',
      fuelType: v.fuelType || 'Diesel',
      currentOdometer: String(v.currentOdometer ?? 0),
      vehicleStatus: String(v.vehicleStatus || v.status || 'AVAILABLE').toUpperCase(),
      description: v.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.registrationNumber.trim() || !form.vehicleType.trim()) {
      toast.error('Registration number and vehicle type are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        registrationNumber: form.registrationNumber.trim().toUpperCase(),
        vehicleType: form.vehicleType.trim(),
        brand: form.brand.trim() || undefined,
        model: form.model.trim() || undefined,
        manufacturingYear: form.manufacturingYear ? Number(form.manufacturingYear) : undefined,
        fuelType: form.fuelType || undefined,
        currentOdometer: Number(form.currentOdometer) || 0,
        vehicleStatus: form.vehicleStatus,
        description: form.description.trim() || undefined,
      };

      if (editingVehicle) {
        await updateVehicle(editingVehicle._id || editingVehicle.id, payload);
        toast.success('Vehicle updated successfully.');
      } else {
        await createVehicle(payload);
        toast.success('Vehicle added successfully.');
      }
      setModalOpen(false);
      await loadVehicles();
    } catch (err) {
      toast.error(err?.message || 'Failed to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (v) => {
    const id = v._id || v.id;
    if (!id) return;
    setBusyId(id);
    try {
      await deactivateVehicle(id);
      toast.success(`Vehicle ${v.registrationNumber} marked inactive.`);
      await loadVehicles();
    } catch (err) {
      toast.error(err?.message || 'Failed to deactivate vehicle.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicles"
        subtitle="Track fleet assets, fuel types, odometer readings, and operational readiness."
        actions={
          <>
            <button
              type="button"
              onClick={loadVehicles}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            {canManage && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Vehicle
              </button>
            )}
          </>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Vehicles', value: counts.total, icon: Truck, tone: 'bg-slate-100 text-slate-600' },
          { label: 'Available', value: counts.available, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'In Use', value: counts.inUse, icon: Gauge, tone: 'bg-sky-50 text-sky-600' },
          { label: 'Maintenance', value: counts.maintenance, icon: Wrench, tone: 'bg-amber-50 text-amber-600' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{stat.label}</p>
                <p className="mt-0.5 text-2xl font-semibold tabular-nums text-slate-900">{stat.value}</p>
              </div>
              <div className={`flex h-8 w-8 items-center justify-center rounded-md ${stat.tone}`}>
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
            placeholder="Search registration, brand, model..."
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Vehicles Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
            Loading vehicles...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center">
            <AlertCircle className="h-6 w-6 text-rose-500" />
            <p className="text-xs font-medium text-slate-900">{error}</p>
            <button type="button" onClick={loadVehicles} className="btn-secondary">
              Try Again
            </button>
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
            <Truck className="h-7 w-7 text-slate-300" />
            <p className="text-xs font-semibold text-slate-700">No vehicles found</p>
            <p className="text-xs text-slate-400">Try adjusting your filters or add a new vehicle.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Vehicle</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Fuel</th>
                  <th className="px-4 py-2.5">Odometer</th>
                  <th className="px-4 py-2.5">Status</th>
                  {canManage && <th className="px-4 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredVehicles.map((v) => {
                  const id = v._id || v.id;
                  const status = String(v.vehicleStatus || v.status || 'AVAILABLE').toUpperCase();
                  return (
                    <tr key={id} className="transition hover:bg-slate-50/80">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600">
                            <Truck className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <span className="inline-block rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-white">
                              {v.registrationNumber}
                            </span>
                            <p className="mt-0.5 text-xs text-slate-600">
                              {[v.brand, v.model, v.manufacturingYear].filter(Boolean).join(' ') || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-700">{v.vehicleType || '—'}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
                          <Fuel className="h-3 w-3 text-slate-500" />
                          {v.fuelType || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs font-medium tabular-nums text-slate-700">
                        {Number(v.currentOdometer || 0).toLocaleString()} km
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={status} showDot />
                      </td>
                      {canManage && (
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(v)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            {status !== 'INACTIVE' && (
                              <button
                                type="button"
                                disabled={busyId === id}
                                onClick={() => handleDeactivate(v)}
                                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                              >
                                <Ban className="h-3 w-3" />
                                Deactivate
                              </button>
                            )}
                          </div>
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="page-enter w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Enter fleet asset registration and specification details.
                </p>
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">Registration Number *</label>
                  <input
                    type="text"
                    required
                    value={form.registrationNumber}
                    onChange={(e) => setForm((p) => ({ ...p, registrationNumber: e.target.value.toUpperCase() }))}
                    className="input-field font-mono uppercase"
                    placeholder="TN01AB1234"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Vehicle Type *</label>
                  <select
                    value={form.vehicleType}
                    onChange={(e) => setForm((p) => ({ ...p, vehicleType: e.target.value }))}
                    className="input-field"
                  >
                    {VEHICLE_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Brand</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                    className="input-field"
                    placeholder="Tata"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Model</label>
                  <input
                    type="text"
                    value={form.model}
                    onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
                    className="input-field"
                    placeholder="Prima 5530"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Fuel Type</label>
                  <select
                    value={form.fuelType}
                    onChange={(e) => setForm((p) => ({ ...p, fuelType: e.target.value }))}
                    className="input-field"
                  >
                    {FUEL_TYPES.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Manufacturing Year</label>
                  <input
                    type="number"
                    min="1980"
                    max="2030"
                    value={form.manufacturingYear}
                    onChange={(e) => setForm((p) => ({ ...p, manufacturingYear: e.target.value }))}
                    className="input-field"
                    placeholder="2024"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Current Odometer (km)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.currentOdometer}
                    onChange={(e) => setForm((p) => ({ ...p, currentOdometer: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
                  <select
                    value={form.vehicleStatus}
                    onChange={(e) => setForm((p) => ({ ...p, vehicleStatus: e.target.value }))}
                    className="input-field"
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="IN_USE">In Use</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Description / Notes</label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    className="input-field"
                    placeholder="Optional notes about this vehicle..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingVehicle ? 'Save Changes' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default VehiclesPage;
