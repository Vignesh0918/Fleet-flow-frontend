import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, MailCheck, MailWarning, RefreshCw, Send, LogOut, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function VerifyEmailPage() {
  const { firebaseUser, user, resendVerificationEmail, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busyAction, setBusyAction] = useState('');

  const isVerified = Boolean(firebaseUser?.emailVerified);
  const displayEmail = firebaseUser?.email || user?.email || 'your email address';

  const handleResend = async () => {
    setStatusMessage('');
    setErrorMessage('');
    setBusyAction('resend');
    try {
      await resendVerificationEmail?.();
      setStatusMessage('Verification email sent. Please check your inbox and spam folder.');
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to resend verification email.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRefresh = async () => {
    setStatusMessage('');
    setErrorMessage('');
    setBusyAction('refresh');
    try {
      await refreshUser?.();
      if (firebaseUser?.emailVerified) {
        navigate('/dashboard', { replace: true });
      } else {
        setStatusMessage('Checked verification status. Click Continue once verified.');
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to refresh verification status.');
    } finally {
      setBusyAction('');
    }
  };

  const handleLogout = async () => {
    setBusyAction('logout');
    try {
      await logout?.();
      navigate('/login', { replace: true });
    } finally {
      setBusyAction('');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-sm">
            <Truck className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">
            FleetFlow
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div
            className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
              isVerified
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-amber-50 text-amber-600'
            }`}
          >
            {isVerified ? (
              <MailCheck className="h-6 w-6" />
            ) : (
              <MailWarning className="h-6 w-6" />
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isVerified ? 'Email verified' : 'Verify your email'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isVerified ? (
              <>
                Your email <span className="font-medium text-slate-900">{displayEmail}</span>{' '}
                is verified and ready to use.
              </>
            ) : (
              <>
                We sent a verification link to{' '}
                <span className="font-medium text-slate-900">{displayEmail}</span>.
                Please verify your email to continue to FleetFlow.
              </>
            )}
          </p>

          {statusMessage && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <div className="mt-6 space-y-3">
            {isVerified ? (
              <button
                type="button"
                onClick={() => navigate('/dashboard', { replace: true })}
                className="btn-primary w-full"
              >
                Continue to Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={busyAction !== ''}
                  className="btn-primary w-full"
                >
                  <Send className="h-4 w-4" />
                  {busyAction === 'resend' ? 'Sending...' : 'Resend verification email'}
                </button>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={busyAction !== ''}
                  className="btn-secondary w-full"
                >
                  <RefreshCw className={`h-4 w-4 ${busyAction === 'refresh' ? 'animate-spin' : ''}`} />
                  {busyAction === 'refresh' ? 'Refreshing...' : "I've verified my email"}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              disabled={busyAction !== ''}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
