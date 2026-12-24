import React from 'react';

const STATUS_STYLES = {
  // Connectivity & system health
  CONNECTED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  ONLINE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  HEALTHY: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  OK: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CONFIGURED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  DISCONNECTED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  OFFLINE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  ERROR: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  UNAVAILABLE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  DEGRADED: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  CHECKING: 'bg-slate-100 text-slate-600 ring-slate-500/20',

  // Account & verification states
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  VERIFIED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  INACTIVE: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  SUSPENDED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  EXPIRING: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  UNVERIFIED: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  EXPIRED: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  // Maintenance, Trips, Expenses, Vehicles & Drivers statuses
  REQUESTED: 'bg-purple-50 text-purple-700 ring-purple-600/20',
  APPROVED: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  IN_PROGRESS: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  REJECTED: 'bg-red-50 text-red-700 ring-red-600/20',
  PAID: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  SCHEDULED: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  ASSIGNED: 'bg-cyan-50 text-cyan-700 ring-cyan-600/20',
  AVAILABLE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  IN_USE: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  MAINTENANCE: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  ON_LEAVE: 'bg-amber-50 text-amber-700 ring-amber-600/20',

  // FleetFlow Roles
  SUPER_ADMIN: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  ADMIN: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  FLEET_MANAGER: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  ACCOUNTANT: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  MAINTENANCE_STAFF: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  DRIVER: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  VIEWER: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

const DOT_COLORS = {
  CONNECTED: 'bg-emerald-500',
  ONLINE: 'bg-emerald-500',
  HEALTHY: 'bg-emerald-500',
  OK: 'bg-emerald-500',
  CONFIGURED: 'bg-emerald-500',
  ACTIVE: 'bg-emerald-500',
  AVAILABLE: 'bg-emerald-500',
  COMPLETED: 'bg-emerald-500',
  VERIFIED: 'bg-emerald-500',
  PAID: 'bg-teal-500',
  REQUESTED: 'bg-purple-500',
  APPROVED: 'bg-blue-500',
  SCHEDULED: 'bg-indigo-500',
  ASSIGNED: 'bg-cyan-500',
  IN_USE: 'bg-sky-500',
  IN_PROGRESS: 'bg-amber-500',
  MAINTENANCE: 'bg-orange-500',
  ON_LEAVE: 'bg-amber-500',
  DISCONNECTED: 'bg-rose-500',
  OFFLINE: 'bg-rose-500',
  ERROR: 'bg-rose-500',
  UNAVAILABLE: 'bg-rose-500',
  SUSPENDED: 'bg-rose-500',
  CANCELLED: 'bg-rose-500',
  REJECTED: 'bg-red-500',
  EXPIRED: 'bg-rose-500',
  DEGRADED: 'bg-amber-500',
  PENDING: 'bg-amber-500',
  EXPIRING: 'bg-amber-500',
  UNVERIFIED: 'bg-amber-500',
  INACTIVE: 'bg-slate-400',
  CHECKING: 'bg-slate-400 animate-pulse',
};

export function StatusBadge({ status, label, showDot = false, className = '' }) {
  const normalizedKey = String(status || 'UNKNOWN').toUpperCase().replace(/\s+/g, '_');
  const styleClass = STATUS_STYLES[normalizedKey] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  const dotClass = DOT_COLORS[normalizedKey];
  const displayText = label || String(status || 'Unknown').replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${styleClass} ${className}`}
    >
      {showDot && dotClass ? (
        <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
      ) : null}
      {displayText}
    </span>
  );
}

export default StatusBadge;
