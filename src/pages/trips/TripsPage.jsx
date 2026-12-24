import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Route,
  Search,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import { createTrip, getTrips, updateTripStatus } from '../../services/tripService.js';
import { getVehicles } from '../../services/vehicleService.js';
import { getDrivers } from '../../services/driverService.js';

const STATUS_FILTERS = ['ALL', 'SCHEDULED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const MANAGE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER']);

const EMPTY_TRIP_FORM = {
  vehicleId: '',
  driverId: '',
  startingLocation: '',
  destination: '',
  scheduledStartDate: '',
  startingOdometer: '',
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

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function TripsPage() {
  const { userProfile } = useAuth();
  const toast = useToast();

  const role = String(userProfile?.role || '').toUpperCase();
  const canManage = MANAGE_ROLES.has(role);
  const canUpdateStatus = canManage || role === 'DRIVER';

  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_TRIP_FORM);
  const [creating, setCreating] = useState(false);

  const [statusModal, setStatusModal] = useState({
    open: false,
    trip: null,
    targetStatus: '',
    odometer: '',
    notes: '',
    submitting: false,
    error: '',
  });

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTrips({ limit: 200 });
      setTrips(extractList(res, ['trips']));
    } catch (err) {
      setError(err?.message || 'Unable to load trips.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrips();
    getVehicles({ limit: 200 })
      .then((res) => setVehicles(extractList(res, ['vehicles'])))
      .catch(() => {});
    getDrivers({ limit: 200 })
      .then((res) => setDrivers(extractList(res, ['drivers'])))
      .catch(() => {});
  }, [loadTrips]);

  const vehicleMap = useMemo(() => {
    const m = new Map();
    vehicles.forEach((v) => m.set(String(v._id || v.id), v));
    return m;
  }, [vehicles]);

  const driverMap = useMemo(() => {
    const m = new Map();
    drivers.forEach((d) => m.set(String(d._id || d.id), d));
    return m;
  }, [drivers]);

  const counts = useMemo(() => {
    const c = { total: trips.length, inProgress: 0, scheduled: 0, completed: 0 };
    trips.forEach((t) => {
      const st = String(t.tripStatus || t.status || '').toUpperCase();
      if (st === 'IN_PROGRESS') c.inProgress += 1;
      else if (st === 'SCHEDULED' || st === 'ASSIGNED') c.scheduled += 1;
      else if (st === 'COMPLETED') c.completed += 1;
    });
    return c;
  }, [trips]);

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trips.filter((t) => {
      const st = String(t.tripStatus || t.status || 'SCHEDULED').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return [t.tripNumber, t.startingLocation, t.destination, st]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [trips, statusFilter, searchQuery]);

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    if (!createForm.vehicleId || !createForm.driverId || !createForm.startingLocation.trim() || !createForm.destination.trim()) {
      toast.error('Vehicle, driver, starting location, and destination are required.');
      return;
    }

    setCreating(true);
    try {
      await createTrip({
        vehicleId: createForm.vehicleId,
        driverId: createForm.driverId,
        startingLocation: createForm.startingLocation.trim(),
        destination: createForm.destination.trim(),
        scheduledStartDate: createForm.scheduledStartDate || undefined,
        startingOdometer: createForm.startingOdometer !== '' ? Number(createForm.startingOdometer) : undefined,
        notes: createForm.notes.trim() || undefined,
      });
      toast.success('Trip created successfully.');
      setCreateOpen(false);
      setCreateForm(EMPTY_TRIP_FORM);
      await loadTrips();
    } catch (err) {
      toast.error(err?.message || 'Failed to create trip.');
    } finally {
      setCreating(false);
    }
  };

  const openStatusAction = (trip, targetStatus) => {
    const defaultOdo =
      targetStatus === 'IN_PROGRESS'
        ? trip.startingOdometer ?? ''
        : targetStatus === 'COMPLETED'
          ? trip.endingOdometer ?? trip.startingOdometer ?? ''
          : '';
    setStatusModal({
      open: true,
      trip,
      targetStatus,
      odometer: defaultOdo === null ? '' : String(defaultOdo),
      notes: '',
      submitting: false,
      error: '',
    });
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    const { trip, targetStatus, odometer, notes } = statusModal;
    if (!trip) return;

    if (targetStatus === 'COMPLETED' && odometer !== '') {
      const startOdo = Number(trip.startingOdometer || 0);
      if (Number(odometer) < startOdo) {
        setStatusModal((p) => ({
          ...p,
          error: `Ending odometer cannot be less than starting odometer (${startOdo.toLocaleString()} km).`,
        }));
        return;
      }
    }

    setStatusModal((p) => ({ ...p, submitting: true, error: '' }));
    try {
      const payload = { tripStatus: targetStatus };
      if (targetStatus === 'IN_PROGRESS' && odometer !== '') {
        payload.startingOdometer = Number(odometer);
      }
      if (targetStatus === 'COMPLETED' && odometer !== '') {
        payload.endingOdometer = Number(odometer);
      }
      if (notes.trim()) payload.notes = notes.trim();

      await updateTripStatus(trip._id || trip.id, payload);
      toast.success(`Trip updated to ${targetStatus.replace(/_/g, ' ')}.`);
      setStatusModal((p) => ({ ...p, open: false }));
      await loadTrips();
    } catch (err) {
      setStatusModal((p) => ({
        ...p,
        submitting: false,
        error: err?.message || 'Failed to update trip status.',
      }));
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Trips & Dispatch"
        subtitle="Schedule trips, assign vehicles and drivers, and track odometer distance."
        actions={
          <>
            <button
              type="button"
              onClick={loadTrips}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setCreateForm(EMPTY_TRIP_FORM);
                  setCreateOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Trip
              </button>
            )}
          </>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Trips', value: counts.total, icon: Route, tone: 'bg-slate-100 text-slate-600' },
          { label: 'In Progress', value: counts.inProgress, icon: Play, tone: 'bg-sky-50 text-sky-600' },
          { label: 'Scheduled / Assigned', value: counts.scheduled, icon: Clock, tone: 'bg-amber-50 text-amber-600' },
          { label: 'Completed', value: counts.completed, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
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
            placeholder="Search trip #, origin, destination..."
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Trips Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
            Loading trips...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center">
            <AlertCircle className="h-6 w-6 text-rose-500" />
            <p className="text-xs font-medium text-slate-900">{error}</p>
            <button type="button" onClick={loadTrips} className="btn-secondary">
              Try Again
            </button>
          </div>
        ) : filteredTrips.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
            <Route className="h-7 w-7 text-slate-300" />
            <p className="text-xs font-semibold text-slate-700">No trips found</p>
            <p className="text-xs text-slate-400">Adjust your filters or create a new trip.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Trip</th>
                  <th className="px-4 py-2.5">Origin → Destination</th>
                  <th className="px-4 py-2.5">Vehicle / Driver</th>
                  <th className="px-4 py-2.5">Distance</th>
                  <th className="px-4 py-2.5">Status</th>
                  {canUpdateStatus && <th className="px-4 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredTrips.map((trip) => {
                  const id = trip._id || trip.id;
                  const status = String(trip.tripStatus || trip.status || 'SCHEDULED').toUpperCase();
                  const vObj = typeof trip.vehicleId === 'object' ? trip.vehicleId : vehicleMap.get(String(trip.vehicleId));
                  const dObj = typeof trip.driverId === 'object' ? trip.driverId : driverMap.get(String(trip.driverId));

                  return (
                    <tr key={id} className="transition hover:bg-slate-50/80">
                      <td className="px-4 py-2.5">
                        <span className="inline-block rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                          {trip.tripNumber || 'TRIP'}
                        </span>
                        <p className="mt-0.5 text-xs text-slate-500">{formatDate(trip.scheduledStartDate)}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-900">
                          <span>{trip.startingLocation || '—'}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                          <span>{trip.destination || '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-medium text-slate-800">
                            <Truck className="h-3.5 w-3.5 text-slate-400" />
                            {vObj?.registrationNumber || '—'}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            {dObj?.fullName || '—'}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs font-medium tabular-nums text-slate-700">
                        {trip.totalDistance != null
                          ? `${Number(trip.totalDistance).toLocaleString()} km`
                          : trip.startingOdometer != null
                            ? `Start: ${Number(trip.startingOdometer).toLocaleString()} km`
                            : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={status} showDot />
                      </td>
                      {canUpdateStatus && (
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {(status === 'SCHEDULED' || status === 'ASSIGNED') && (
                              <button
                                type="button"
                                onClick={() => openStatusAction(trip, 'IN_PROGRESS')}
                                className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100"
                              >
                                <Play className="h-3 w-3" />
                                Start
                              </button>
                            )}
                            {status === 'IN_PROGRESS' && (
                              <button
                                type="button"
                                onClick={() => openStatusAction(trip, 'COMPLETED')}
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Complete
                              </button>
                            )}
                            {canManage && status !== 'COMPLETED' && status !== 'CANCELLED' && (
                              <button
                                type="button"
                                onClick={() => openStatusAction(trip, 'CANCELLED')}
                                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                              >
                                <Ban className="h-3 w-3" />
                                Cancel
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

      {/* Create Trip Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="page-enter w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Create New Trip</h2>
                <p className="mt-0.5 text-xs text-slate-500">Enter origin, destination, vehicle, and driver.</p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTrip} className="space-y-4 px-4 py-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Vehicle *</label>
                  <select
                    required
                    value={createForm.vehicleId}
                    onChange={(e) => setCreateForm((p) => ({ ...p, vehicleId: e.target.value }))}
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">Driver *</label>
                  <select
                    required
                    value={createForm.driverId}
                    onChange={(e) => setCreateForm((p) => ({ ...p, driverId: e.target.value }))}
                    className="input-field"
                  >
                    <option value="">Select driver</option>
                    {drivers.map((d) => (
                      <option key={d._id || d.id} value={d._id || d.id}>
                        {d.fullName} ({d.employmentStatus})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Starting Location *</label>
                  <input
                    type="text"
                    required
                    value={createForm.startingLocation}
                    onChange={(e) => setCreateForm((p) => ({ ...p, startingLocation: e.target.value }))}
                    className="input-field"
                    placeholder="Chennai Hub"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Destination *</label>
                  <input
                    type="text"
                    required
                    value={createForm.destination}
                    onChange={(e) => setCreateForm((p) => ({ ...p, destination: e.target.value }))}
                    className="input-field"
                    placeholder="Coimbatore Depot"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Scheduled Date</label>
                  <input
                    type="date"
                    value={createForm.scheduledStartDate}
                    onChange={(e) => setCreateForm((p) => ({ ...p, scheduledStartDate: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Starting Odometer (km)</label>
                  <input
                    type="number"
                    min="0"
                    value={createForm.startingOdometer}
                    onChange={(e) => setCreateForm((p) => ({ ...p, startingOdometer: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
                  <textarea
                    rows={2}
                    value={createForm.notes}
                    onChange={(e) => setCreateForm((p) => ({ ...p, notes: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Transition Modal */}
      {statusModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="page-enter w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Update Trip → {statusModal.targetStatus.replace(/_/g, ' ')}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{statusModal.trip?.tripNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setStatusModal((p) => ({ ...p, open: false }))}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleStatusSubmit} className="space-y-4 px-4 py-4">
              {statusModal.error && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{statusModal.error}</span>
                </div>
              )}

              {(statusModal.targetStatus === 'IN_PROGRESS' || statusModal.targetStatus === 'COMPLETED') && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    {statusModal.targetStatus === 'IN_PROGRESS' ? 'Starting Odometer (km)' : 'Ending Odometer (km)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={statusModal.odometer}
                    onChange={(e) => setStatusModal((p) => ({ ...p, odometer: e.target.value }))}
                    className="input-field"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
                <textarea
                  rows={2}
                  value={statusModal.notes}
                  onChange={(e) => setStatusModal((p) => ({ ...p, notes: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setStatusModal((p) => ({ ...p, open: false }))}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={statusModal.submitting} className="btn-primary">
                  {statusModal.submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TripsPage;
