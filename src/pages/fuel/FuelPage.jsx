import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Fuel,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { createFuelRecord, getFuelRecords } from '../../services/fuelService';
import { getVehicles } from '../../services/vehicleService';

const FUEL_TYPES = ['ALL', 'DIESEL', 'PETROL', 'ELECTRIC', 'HYBRID', 'CNG', 'LPG'];

const ALLOWED_MANAGE_ROLES = new Set([
  'SUPER_ADMIN',
  'ADMIN',
  'FLEET_MANAGER',
  'OPERATIONS_MANAGER',
  'ACCOUNTANT',
  'DISPATCHER',
]);

const EMPTY_FUEL_FORM = {
  vehicleId: '',
  fuelType: 'DIESEL',
  quantity: '',
  pricePerLiter: '',
  odometer: '',
  station: '',
  date: new Date().toISOString().slice(0, 10),
  notes: '',
};

function extractList(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return num.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatOdometer(value) {
  if (value === '' || value === null || value === undefined) return '—';
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return `${num.toLocaleString()} km`;
}

function getVehicleLabel(record, vehiclesMap) {
  const vehicleObj =
    (record.vehicle && typeof record.vehicle === 'object' && record.vehicle) ||
    (record.vehicleId && typeof record.vehicleId === 'object' && record.vehicleId) ||
    null;
  if (vehicleObj) {
    const reg = vehicleObj.registrationNumber || vehicleObj.plateNumber || '';
    const model = [vehicleObj.brand || vehicleObj.make, vehicleObj.model]
      .filter(Boolean)
      .join(' ');
    if (reg && model) return `${reg} — ${model}`;
    return reg || model || 'Unknown Vehicle';
  }
  const vId = record.vehicleId || record.vehicle;
  if (vId && vehiclesMap.has(String(vId))) {
    const v = vehiclesMap.get(String(vId));
    const reg = v.registrationNumber || v.plateNumber || '';
    const model = [v.brand || v.make, v.model].filter(Boolean).join(' ');
    return reg && model ? `${reg} — ${model}` : reg || model || 'Unknown Vehicle';
  }
  return record.vehicleRegistration || record.registrationNumber || '—';
}

function Modal({ isOpen, title, subtitle, onClose, children }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fuel-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="fuel-modal-title" className="text-lg font-semibold text-slate-900">
              {title}
            </h2>
            {subtitle ? <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function FuelPage() {
  const { userProfile } = useAuth();
  const toast = useToast();

  const userRole = String(userProfile?.role || '').toUpperCase();
  const canManage = ALLOWED_MANAGE_ROLES.has(userRole);

  const [records, setRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [fuelTypeFilter, setFuelTypeFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FUEL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const vehiclesMap = useMemo(() => {
    const map = new Map();
    vehicles.forEach((v) => {
      const id = v._id || v.id;
      if (id) map.set(String(id), v);
    });
    return map;
  }, [vehicles]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (fuelTypeFilter !== 'ALL') {
        params.fuelType = fuelTypeFilter;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }
      const response = await getFuelRecords(params);
      setRecords(extractList(response, ['fuelRecords', 'records', 'fuel']));
    } catch (err) {
      setError(err.message || 'Failed to load fuel records.');
    } finally {
      setLoading(false);
    }
  }, [fuelTypeFilter, searchQuery]);

  const loadVehicles = useCallback(async () => {
    try {
      const res = await getVehicles();
      setVehicles(extractList(res, ['vehicles']));
    } catch {
      // Optional lookup
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((record) => {
      const type = String(record.fuelType || '').toUpperCase();
      if (fuelTypeFilter !== 'ALL' && type !== fuelTypeFilter) {
        return false;
      }
      if (!q) return true;
      return [
        getVehicleLabel(record, vehiclesMap),
        record.fuelType,
        record.station,
        record.notes,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [records, searchQuery, fuelTypeFilter, vehiclesMap]);

  const previewTotalCost = useMemo(() => {
    const qty = Number(form.quantity);
    const price = Number(form.pricePerLiter);
    if (!Number.isFinite(qty) || !Number.isFinite(price) || qty <= 0 || price <= 0) {
      return null;
    }
    return qty * price;
  }, [form.quantity, form.pricePerLiter]);

  const openAddModal = () => {
    setForm({
      ...EMPTY_FUEL_FORM,
      date: new Date().toISOString().slice(0, 10),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.vehicleId) nextErrors.vehicleId = 'Please select a vehicle.';
    if (!form.fuelType) nextErrors.fuelType = 'Fuel type is required.';
    if (!form.quantity || Number(form.quantity) <= 0) {
      nextErrors.quantity = 'Enter a quantity greater than 0.';
    }
    if (!form.pricePerLiter || Number(form.pricePerLiter) <= 0) {
      nextErrors.pricePerLiter = 'Enter a price per liter greater than 0.';
    }
    if (form.odometer !== '' && Number(form.odometer) < 0) {
      nextErrors.odometer = 'Odometer cannot be negative.';
    }
    if (!form.date) nextErrors.date = 'Date is required.';
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const quantity = Number(form.quantity);
      const pricePerLiter = Number(form.pricePerLiter);
      const payload = {
        vehicleId: form.vehicleId,
        fuelType: form.fuelType,
        quantity,
        pricePerLitre: pricePerLiter,
        ...(form.odometer !== '' ? { odometerReading: Number(form.odometer) } : {}),
        ...(form.station.trim() ? { fuelStation: form.station.trim() } : {}),
        purchaseDate: form.date,
      };
      await createFuelRecord(payload);
      toast.success('Fuel record added successfully.');
      setModalOpen(false);
      await loadRecords();
    } catch (err) {
      toast.error(err.message || 'Failed to add fuel record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Fuel Logs</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track fuel purchases, pricing, and odometer readings across your fleet.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadRecords}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {canManage ? (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Fuel Record
            </button>
          ) : null}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search vehicle, station, fuel type..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {FUEL_TYPES.map((type) => {
            const active = fuelTypeFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setFuelTypeFilter(type)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error state */}
      {error ? (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="flex-1 text-sm">
            <p className="font-semibold">Unable to load fuel records</p>
            <p className="mt-0.5 text-rose-700">{error}</p>
          </div>
          <button
            type="button"
            onClick={loadRecords}
            className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <LoadingSpinner centered label="Loading fuel records..." />
        ) : filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Fuel className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No fuel records found</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {searchQuery || fuelTypeFilter !== 'ALL'
                ? 'Try adjusting your search or fuel type filter.'
                : 'Add your first fuel record to start tracking fleet fuel costs.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Fuel Type</th>
                  <th className="px-4 py-3">Quantity (L)</th>
                  <th className="px-4 py-3">Price / L</th>
                  <th className="px-4 py-3">Total Cost</th>
                  <th className="px-4 py-3">Odometer</th>
                  <th className="px-4 py-3">Station</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((record) => {
                  const id = record._id || record.id;
                  const qty = Number(record.quantity ?? record.liters ?? 0);
                  const price = Number(record.pricePerLitre ?? record.pricePerLiter ?? record.unitPrice ?? 0);
                  const total =
                    record.totalCost != null
                      ? Number(record.totalCost)
                      : qty * price;

                  return (
                    <tr key={id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {getVehicleLabel(record, vehiclesMap)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={record.fuelType || 'OTHER'} />
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {Number.isFinite(qty) ? `${qty.toLocaleString(undefined, { maximumFractionDigits: 2 })} L` : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {formatCurrency(price)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {formatCurrency(total)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatOdometer(record.odometerReading ?? record.odometer)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {record.fuelStation || record.station || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatDate(record.purchaseDate || record.date || record.fueledAt || record.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Fuel Record Modal */}
      <Modal
        isOpen={modalOpen}
        title="Add Fuel Record"
        subtitle="Record a new fuel fill-up. Total cost is calculated automatically."
        onClose={() => !saving && setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Vehicle *</label>
              <select
                name="vehicleId"
                value={form.vehicleId}
                onChange={handleFormChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Select vehicle</option>
                {vehicles.map((v) => {
                  const id = v._id || v.id;
                  const reg = v.registrationNumber || v.plateNumber || 'Unnamed';
                  const model = [v.brand || v.make, v.model].filter(Boolean).join(' ');
                  return (
                    <option key={id} value={id}>
                      {model ? `${reg} — ${model}` : reg}
                    </option>
                  );
                })}
              </select>
              {formErrors.vehicleId ? (
                <p className="mt-1 text-xs text-rose-600">{formErrors.vehicleId}</p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Fuel Type *</label>
              <select
                name="fuelType"
                value={form.fuelType}
                onChange={handleFormChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {FUEL_TYPES.filter((t) => t !== 'ALL').map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              {formErrors.fuelType ? (
                <p className="mt-1 text-xs text-rose-600">{formErrors.fuelType}</p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Quantity (Liters) *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                name="quantity"
                value={form.quantity}
                onChange={handleFormChange}
                placeholder="e.g. 60"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {formErrors.quantity ? (
                <p className="mt-1 text-xs text-rose-600">{formErrors.quantity}</p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Price per Liter ($) *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                name="pricePerLiter"
                value={form.pricePerLiter}
                onChange={handleFormChange}
                placeholder="e.g. 1.65"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {formErrors.pricePerLiter ? (
                <p className="mt-1 text-xs text-rose-600">{formErrors.pricePerLiter}</p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Odometer (km)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                name="odometer"
                value={form.odometer}
                onChange={handleFormChange}
                placeholder="e.g. 45800"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {formErrors.odometer ? (
                <p className="mt-1 text-xs text-rose-600">{formErrors.odometer}</p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date *</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleFormChange}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {formErrors.date ? (
                <p className="mt-1 text-xs text-rose-600">{formErrors.date}</p>
              ) : null}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Station</label>
            <input
              type="text"
              name="station"
              value={form.station}
              onChange={handleFormChange}
              placeholder="e.g. Shell Highway 9"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
            <textarea
              name="notes"
              rows={2}
              value={form.notes}
              onChange={handleFormChange}
              placeholder="Optional receipt or fill-up notes"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Auto-calculated total cost preview */}
          <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3">
            <span className="text-sm font-medium text-indigo-900">Estimated Total Cost</span>
            <span className="text-lg font-bold text-indigo-700">
              {previewTotalCost !== null ? formatCurrency(previewTotalCost) : '$0.00'}
            </span>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default FuelPage;
