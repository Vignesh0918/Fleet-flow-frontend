import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function PermissionRoute({
  allowedRoles = [],
  requiredPermissions = [],
  children,
}) {
  const { user } = useAuth();

  const userRole = user?.role || '';
  const userPermissions = user?.permissions || [];

  const hasRole =
    allowedRoles.length === 0 || allowedRoles.includes(userRole);

  const hasPermissions =
    requiredPermissions.length === 0 ||
    requiredPermissions.every((perm) => userPermissions.includes(perm));

  if (!hasRole || !hasPermissions) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
            Error 403
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            You do not have the required role or permissions to view this page.
            Contact your FleetFlow administrator if you believe this is a mistake.
          </p>
          <div className="mt-6">
            <Link to="/dashboard" className="btn-primary">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
