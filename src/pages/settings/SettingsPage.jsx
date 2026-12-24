import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  Shield,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { markAllNotificationsRead } from '../../services/notificationService.js';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'organization', label: 'Organization', icon: Building2 },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const {
    userProfile,
    firebaseUser,
    resetPassword,
    resendVerificationEmail,
    refreshProfile,
    logout,
  } = useAuth();

  const [activeTab, setActiveTab] = useState('profile');
  const [busyAction, setBusyAction] = useState(null);

  const role = String(userProfile?.role || 'VIEWER').toUpperCase();
  const email = userProfile?.email || firebaseUser?.email || 'Not provided';
  const displayName =
    userProfile?.fullName ||
    userProfile?.displayName ||
    firebaseUser?.displayName ||
    'FleetFlow User';
  const phone = userProfile?.phone || userProfile?.phoneNumber || 'Not provided';
  const status = (userProfile?.status || (userProfile?.isActive === false ? 'inactive' : 'active')).toUpperCase();
  const isEmailVerified = Boolean(firebaseUser?.emailVerified ?? userProfile?.emailVerified);
  const companyName =
    userProfile?.companyId?.name ||
    userProfile?.companyName ||
    (role === 'SUPER_ADMIN' ? 'All Companies (Platform Access)' : 'Not assigned');
  const branchName =
    userProfile?.branchId?.name ||
    userProfile?.branchName ||
    (role === 'SUPER_ADMIN' ? 'All Branches (Platform Access)' : 'Not assigned');
  const initials = getInitials(displayName, email);

  const handleRefreshProfile = async () => {
    setBusyAction('refresh');
    try {
      await refreshProfile();
      toast.success('Profile details refreshed.');
    } catch {
      toast.error('Could not refresh profile. Please try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!email || email === 'Not provided') {
      toast.error('No email address found for your account.');
      return;
    }
    setBusyAction('password');
    try {
      await resetPassword(email);
      toast.success(`Password reset link sent to ${email}.`);
    } catch (err) {
      toast.error(err?.message || 'Could not send password reset email.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResendVerification = async () => {
    setBusyAction('verify');
    try {
      await resendVerificationEmail();
      toast.success('Verification email sent. Please check your inbox.');
    } catch (err) {
      toast.error(err?.message || 'Could not send verification email.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleMarkAllRead = async () => {
    setBusyAction('notif');
    try {
      await markAllNotificationsRead();
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Could not update notifications right now.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('You have been signed out.');
      navigate('/login', { replace: true });
    } catch {
      toast.error('Failed to sign out. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage your account profile, organization scope, security, and preferences.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefreshProfile}
          disabled={busyAction === 'refresh'}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${busyAction === 'refresh' ? 'animate-spin' : ''}`} />
          Refresh Profile
        </button>
      </div>

      {/* Account Summary Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm ring-4 ring-indigo-50">
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-slate-900">{displayName}</h2>
            <p className="truncate text-sm text-slate-500">{email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={role} />
              <StatusBadge status={status} showDot />
            </div>
          </div>
        </div>
      </div>

      {/* Tabbed Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Navigation Tabs */}
        <aside className="lg:col-span-3">
          <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xs lg:flex-col">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Tab Content */}
        <section className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="page-enter rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900">Profile Information</h3>
              <p className="mt-0.5 text-sm text-slate-500">
                Your personal details registered in FleetFlow.
              </p>

              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200/70">
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Full Name</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-slate-900">{displayName}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200/70">
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Email Address</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-slate-900">{email}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200/70">
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Phone Number</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-slate-900">{phone}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200/70">
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Assigned Role</dt>
                  <dd className="mt-2">
                    <StatusBadge status={role} />
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {activeTab === 'organization' && (
            <div className="page-enter rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900">Organization Assignment</h3>
              <p className="mt-0.5 text-sm text-slate-500">
                Your authorized company and branch data scope.
              </p>

              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200/70">
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Company</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-slate-900">{companyName}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200/70">
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Branch</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-slate-900">{branchName}</dd>
                </div>
              </dl>

              <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-indigo-800">
                Need to update your company or branch assignment? Please contact your FleetFlow administrator.
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="page-enter space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Security &amp; Session</h3>
                <p className="mt-0.5 text-sm text-slate-500">
                  Manage your password, email verification, and active session.
                </p>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <KeyRound className="mt-0.5 h-5 w-5 text-slate-400" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Password</p>
                      <p className="text-xs text-slate-500">
                        Receive a secure password reset link at your registered email address.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSendPasswordReset}
                    disabled={busyAction === 'password'}
                    className="inline-flex w-36 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    {busyAction === 'password' ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </div>

                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-5 w-5 text-slate-400" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Email Verification</p>
                      <p className="text-xs text-slate-500">
                        {isEmailVerified
                          ? 'Your email address has been verified.'
                          : 'Your email address is not verified yet.'}
                      </p>
                    </div>
                  </div>
                  {isEmailVerified ? (
                    <span className="inline-flex w-36 shrink-0 items-center justify-center gap-1.5 rounded-md bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={busyAction === 'verify'}
                      className="inline-flex w-36 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                    >
                      {busyAction === 'verify' ? 'Sending...' : 'Verify Email'}
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <LogOut className="mt-0.5 h-5 w-5 text-rose-500" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Sign Out</p>
                      <p className="text-xs text-slate-500">
                        End your current session on this browser safely.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex w-36 shrink-0 items-center justify-center rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="page-enter rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900">Notification Preferences</h3>
              <p className="mt-0.5 text-sm text-slate-500">
                Manage your in-app FleetFlow alerts and inbox.
              </p>

              <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Clear Unread Alerts</p>
                  <p className="text-xs text-slate-500">
                    Mark all your current in-app notifications as read.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={busyAction === 'notif'}
                  className="shrink-0 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {busyAction === 'notif' ? 'Updating...' : 'Mark All Read'}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
