import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

export default function ProtectedRoute({ children }) {
  const { user, userProfile, firebaseUser, loading, error, logout, refreshProfile } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <LoadingSpinner size="lg" label="Loading FleetFlow..." />
      </div>
    );
  }

  if (!user && !firebaseUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const profile = userProfile ?? user;

  // Distinguish transient verification failure (no profile loaded) from an actual inactive account.
  if (firebaseUser && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">
            Unable to load your workspace
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {error || 'Something went wrong while verifying your session. Please try again.'}
          </p>
          {firebaseUser.email ? (
            <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-500">
              Signed in as {firebaseUser.email}
            </p>
          ) : null}
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => refreshProfile?.()}
              className="inline-flex w-full items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isAccountActive =
    Boolean(profile) &&
    (String(profile.status || '').toLowerCase() === 'active' || profile.isActive === true);

  if (firebaseUser && !isAccountActive) {
    const accountEmail = firebaseUser?.email || profile?.email;
    const statusLabel = profile?.status ? String(profile.status).toUpperCase() : 'UNAVAILABLE';

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
            Access Restricted
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Account Inactive
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {profile
              ? `Your FleetFlow account is currently ${statusLabel.toLowerCase()} and cannot access the dashboard.`
              : 'Your account profile could not be verified or has not been activated yet.'}{' '}
            Please contact your FleetFlow administrator for assistance.
          </p>
          {accountEmail ? (
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500">
              Signed in as {accountEmail}
            </p>
          ) : null}
          <div className="mt-6">
            <button
              type="button"
              onClick={() => logout()}
              className="btn-primary inline-flex w-full items-center justify-center gap-2"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
