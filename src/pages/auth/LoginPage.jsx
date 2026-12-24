import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  Mail,
  Route,
  ShieldCheck,
  Truck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const MODULES = [
  { icon: Building2, label: 'Companies & Branches', note: 'Multi-tenant organization control' },
  { icon: Truck, label: 'Vehicles & Drivers', note: 'Fleet inventory and licence tracking' },
  { icon: Route, label: 'Trips & Dispatch', note: 'Scheduling and odometer distance logs' },
  { icon: Wrench, label: 'Maintenance & Expenses', note: 'Work orders, fuel, and approvals' },
  { icon: FileText, label: 'Documents & Reports', note: 'Compliance vault and operational analytics' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const from = location.state?.from?.pathname || '/dashboard';

  const onSubmit = async ({ email, password }) => {
    setSubmitError('');
    try {
      await login(email, password);
      toast.success('Signed in successfully.');
      navigate(from, { replace: true });
    } catch (err) {
      setSubmitError(err?.message || 'Invalid email or password. Please try again.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 sm:p-8">
      <div className="page-enter grid w-full max-w-4xl overflow-hidden rounded-xl border border-slate-300/80 bg-white shadow-lg shadow-slate-300/40 md:grid-cols-12">
        {/* Left Corporate Software Panel */}
        <div className="relative hidden flex-col justify-between bg-slate-900 p-8 text-white md:col-span-5 md:flex">
          <div>
            <div className="flex items-center gap-2.5 border-b border-slate-800 pb-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Truck className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold tracking-tight">FleetFlow</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 ring-1 ring-slate-700">
                    ERP
                  </span>
                </div>
                <span className="block text-[11px] text-slate-400">Vehicle Management Suite</span>
              </div>
            </div>

            <div className="mt-7">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Included Modules
              </p>
              <ul className="mt-3 space-y-2.5">
                {MODULES.map((m) => {
                  const Icon = m.icon;
                  return (
                    <li
                      key={m.label}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-800/80 bg-slate-800/40 px-3 py-2"
                    >
                      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                      <div className="min-w-0 leading-tight">
                        <p className="text-xs font-medium text-slate-100">{m.label}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{m.note}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-2 border-t border-slate-800 pt-4 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>Role-based access &amp; tenant isolation enforced</span>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="flex flex-col justify-between p-7 sm:p-10 md:col-span-7">
          <div>
            {/* Mobile Brand */}
            <div className="mb-6 flex items-center gap-2.5 md:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <Truck className="h-4 w-4" />
              </div>
              <span className="text-base font-semibold text-slate-900">FleetFlow ERP</span>
            </div>

            <div className="border-b border-slate-200 pb-4">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Sign in to workspace
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Enter your authorized work email and password to continue.
              </p>
            </div>

            {submitError && (
              <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    className="block w-full rounded-md border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="block w-full rounded-md border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>
              New user?{' '}
              <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
                Create account
              </Link>
            </span>
            <span>Authorized personnel only</span>
          </div>
        </div>
      </div>
    </div>
  );
}
