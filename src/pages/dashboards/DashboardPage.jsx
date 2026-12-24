import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  FileWarning,
  Fuel,
  IndianRupee,
  Receipt,
  Route,
  Truck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import {
  getDashboardReport,
  getExpenseReport,
  getVehicleReport,
} from '../../services/reportService.js';

function formatNumber(value) {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? num.toLocaleString('en-IN') : '0';
}

function formatCurrency(value) {
  const num = Number(value ?? 0);
  return `₹${Number.isFinite(num) ? num.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '0'}`;
}

const ROLE_CONFIG = {
  SUPER_ADMIN: {
    subtitle: 'Executive overview across all companies, branches, and fleet operations.',
    showVehicleChart: true,
    showExpenseChart: true,
    quickLinks: [
      { label: 'Companies', to: '/companies', icon: Building2 },
      { label: 'Users', to: '/users', icon: Users },
      { label: 'Reports', to: '/reports', icon: BarChart3, primary: true },
    ],
    cards: [
      { key: 'totalCompanies', label: 'Total Companies', to: '/companies', icon: Building2 },
      { key: 'totalUsers', label: 'Total Users', to: '/users', icon: Users },
      { key: 'totalVehicles', label: 'Total Vehicles', to: '/vehicles', icon: Truck },
      { key: 'totalDrivers', label: 'Total Drivers', to: '/drivers', icon: Users },
      { key: 'totalTrips', label: 'Total Trips', to: '/trips', icon: Route },
      { key: 'overallExpenses', label: 'Overall Expenses', to: '/expenses', icon: IndianRupee, format: 'currency' },
    ],
  },
  ADMIN: {
    subtitle: 'Company-wide operational metrics, approvals, and compliance alerts.',
    showVehicleChart: true,
    showExpenseChart: true,
    quickLinks: [
      { label: 'Vehicles', to: '/vehicles', icon: Truck },
      { label: 'Users', to: '/users', icon: Users },
      { label: 'Reports', to: '/reports', icon: BarChart3, primary: true },
    ],
    cards: [
      { key: 'totalVehicles', label: 'Total Vehicles', to: '/vehicles', icon: Truck },
      { key: 'availableVehicles', label: 'Available Vehicles', to: '/vehicles', icon: CheckCircle2 },
      { key: 'totalDrivers', label: 'Total Drivers', to: '/drivers', icon: Users },
      { key: 'totalTrips', label: 'Total Trips', to: '/trips', icon: Route },
      { key: 'activeMaintenance', label: 'Active Maintenance', to: '/maintenance', icon: Wrench },
      { key: 'pendingExpenses', label: 'Pending Expenses', to: '/expenses', icon: Receipt },
    ],
  },
  FLEET_MANAGER: {
    subtitle: 'Live fleet availability, dispatch activity, and maintenance status.',
    showVehicleChart: true,
    showExpenseChart: false,
    quickLinks: [
      { label: 'Vehicles', to: '/vehicles', icon: Truck },
      { label: 'Maintenance', to: '/maintenance', icon: Wrench },
      { label: 'Trips', to: '/trips', icon: Route, primary: true },
    ],
    cards: [
      { key: 'totalVehicles', label: 'Total Vehicles', to: '/vehicles', icon: Truck },
      { key: 'availableVehicles', label: 'Available Vehicles', to: '/vehicles', icon: CheckCircle2 },
      { key: 'totalDrivers', label: 'Total Drivers', to: '/drivers', icon: Users },
      { key: 'activeTrips', label: 'Active Trips', to: '/trips', icon: Route },
      { key: 'pendingMaintenance', label: 'Pending Maintenance', to: '/maintenance', icon: Wrench },
      { key: 'expiringDocuments', label: 'Expiring Docs', to: '/documents', icon: FileWarning },
    ],
  },
  DRIVER: {
    subtitle: 'Your assigned trips, schedules, and personal compliance documents.',
    showVehicleChart: false,
    showExpenseChart: false,
    quickLinks: [
      { label: 'My Documents', to: '/documents', icon: FileText },
      { label: 'My Trips', to: '/trips', icon: Route, primary: true },
    ],
    cards: [
      { key: 'assignedTrips', label: 'Assigned Trips', to: '/trips', icon: Route },
      { key: 'upcomingTrips', label: 'Upcoming Trips', to: '/trips', icon: CalendarClock },
      { key: 'activeTrips', label: 'Active Trips', to: '/trips', icon: Truck },
      { key: 'completedTrips', label: 'Completed Trips', to: '/trips', icon: CheckCircle2 },
      { key: 'myDocuments', label: 'My Documents', to: '/documents', icon: FileText },
    ],
  },
  ACCOUNTANT: {
    subtitle: 'Expense claims, approvals, fuel spend, and financial summaries.',
    showVehicleChart: false,
    showExpenseChart: true,
    quickLinks: [
      { label: 'Fuel Logs', to: '/fuel', icon: Fuel },
      { label: 'Reports', to: '/reports', icon: BarChart3 },
      { label: 'Expenses', to: '/expenses', icon: Receipt, primary: true },
    ],
    cards: [
      { key: 'totalExpenses', label: 'Total Expense Claims', to: '/expenses', icon: Receipt },
      { key: 'pendingExpenses', label: 'Pending', to: '/expenses', icon: Clock },
      { key: 'approvedExpenses', label: 'Approved', to: '/expenses', icon: CheckCircle2 },
      { key: 'paidExpenses', label: 'Paid', to: '/expenses', icon: Wallet },
      { key: 'fuelExpenses', label: 'Fuel Spend', to: '/fuel', icon: Fuel, format: 'currency' },
      { key: 'totalExpenseAmount', label: 'Total Amount', to: '/expenses', icon: IndianRupee, format: 'currency' },
    ],
  },
  MAINTENANCE_STAFF: {
    subtitle: 'Workshop queue, in-progress repairs, and maintenance cost summary.',
    showVehicleChart: false,
    showExpenseChart: false,
    quickLinks: [
      { label: 'Vehicles', to: '/vehicles', icon: Truck },
      { label: 'Documents', to: '/documents', icon: FileText },
      { label: 'Maintenance', to: '/maintenance', icon: Wrench, primary: true },
    ],
    cards: [
      { key: 'pendingRequests', label: 'Pending Requests', to: '/maintenance', icon: Clock },
      { key: 'inProgressMaintenance', label: 'In Progress', to: '/maintenance', icon: Wrench },
      { key: 'completedMaintenance', label: 'Completed', to: '/maintenance', icon: CheckCircle2 },
      { key: 'vehiclesInMaintenance', label: 'Vehicles in Workshop', to: '/vehicles', icon: Truck },
      { key: 'totalMaintenanceCost', label: 'Total Maintenance Cost', to: '/maintenance', icon: IndianRupee, format: 'currency' },
    ],
  },
  VIEWER: {
    subtitle: 'Read-only visibility into authorized fleet metrics and reports.',
    showVehicleChart: false,
    showExpenseChart: false,
    quickLinks: [
      { label: 'Vehicles', to: '/vehicles', icon: Truck },
      { label: 'Reports', to: '/reports', icon: BarChart3, primary: true },
    ],
    cards: [
      { key: 'totalVehicles', label: 'Total Vehicles', to: '/vehicles', icon: Truck },
      { key: 'totalDrivers', label: 'Total Drivers', to: '/drivers', icon: Users },
      { key: 'totalTrips', label: 'Total Trips', to: '/trips', icon: Route },
      { key: 'expiringDocuments', label: 'Expiring Documents', to: '/documents', icon: FileWarning },
    ],
  },
};

export function DashboardPage() {
  const { user, userProfile } = useAuth();
  const [kpis, setKpis] = useState(null);
  const [vehicleChart, setVehicleChart] = useState([]);
  const [expenseChart, setExpenseChart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const role = String(userProfile?.role || 'VIEWER').toUpperCase();
  const config = ROLE_CONFIG[role] || ROLE_CONFIG.VIEWER;

  useEffect(() => {
    if (!userProfile) return;
    let active = true;
    setLoading(true);
    setError('');

    const requests = [
      getDashboardReport().catch((err) => {
        if (active) setError(err?.message || 'Failed to load dashboard metrics.');
        return null;
      }),
      config.showVehicleChart ? getVehicleReport().catch(() => null) : Promise.resolve(null),
      config.showExpenseChart ? getExpenseReport().catch(() => null) : Promise.resolve(null),
    ];

    Promise.all(requests)
      .then(([dashRes, vehRes, expRes]) => {
        if (!active) return;
        setKpis(dashRes?.data || null);

        if (config.showVehicleChart) {
          const vRows = vehRes?.data?.byStatus || [];
          setVehicleChart(
            vRows.map((r) => ({
              name: String(r.status || 'UNKNOWN').replace(/_/g, ' '),
              count: Number(r.count || 0),
            }))
          );
        } else {
          setVehicleChart([]);
        }

        if (config.showExpenseChart) {
          const eRows = expRes?.data?.byCategory || [];
          setExpenseChart(
            eRows.map((r) => ({
              name: String(r.category || 'Other'),
              total: Number(r.totalAmount ?? r.total ?? 0),
            }))
          );
        } else {
          setExpenseChart([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userProfile, config.showVehicleChart, config.showExpenseChart]);

  const displayName =
    userProfile?.fullName ||
    userProfile?.displayName ||
    user?.displayName ||
    userProfile?.email?.split('@')[0] ||
    'User';

  const company =
    userProfile?.companyId?.name ||
    userProfile?.companyName ||
    (role === 'SUPER_ADMIN' ? 'All Companies' : '');

  const showCharts = config.showVehicleChart || config.showExpenseChart;
  const bothCharts = config.showVehicleChart && config.showExpenseChart;
  const gridColsClass =
    config.cards.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Welcome back, ${displayName}`}
        subtitle={company ? `${company} · ${config.subtitle}` : config.subtitle}
        actions={config.quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to + item.label}
              to={item.to}
              className={
                item.primary
                  ? 'inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800'
                  : 'inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50'
              }
            >
              <Icon className={item.primary ? 'h-4 w-4' : 'h-4 w-4 text-slate-500'} />
              {item.label}
            </Link>
          );
        })}
      />

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700"
        >
          {error}
        </div>
      ) : null}

      {/* KPI Metrics Grid */}
      <section aria-labelledby="kpi-heading">
        <div className="mb-2 flex items-center justify-between">
          <h2 id="kpi-heading" className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Key Metrics
          </h2>
          {loading && <LoadingSpinner size="sm" />}
        </div>

        <div className={`grid grid-cols-1 gap-3 ${gridColsClass}`}>
          {config.cards.map((card) => {
            const Icon = card.icon;
            const rawValue = kpis?.[card.key];
            const displayValue =
              loading || rawValue === undefined || rawValue === null
                ? '—'
                : card.format === 'currency'
                  ? formatCurrency(rawValue)
                  : formatNumber(rawValue);

            return (
              <Link
                key={card.key}
                to={card.to}
                className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500">{card.label}</p>
                  <div className="flex items-center gap-1.5">
                    <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 transition-colors group-hover:text-slate-600" />
                  </div>
                </div>
                <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                  {displayValue}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Role-Specific Analytics Charts */}
      {showCharts ? (
        <section className={`grid gap-4 ${bothCharts ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
          {config.showVehicleChart ? (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Fleet by Status</h3>
                  <p className="text-xs text-slate-500">Distribution of vehicles across operational states</p>
                </div>
                <Link to="/vehicles" className="text-xs font-medium text-slate-600 hover:text-slate-900">
                  View all
                </Link>
              </div>

              {vehicleChart.length === 0 ? (
                <div className="flex h-56 flex-col items-center justify-center rounded-md border border-dashed border-slate-200 text-center">
                  <Truck className="h-5 w-5 text-slate-300" />
                  <p className="mt-1.5 text-xs font-medium text-slate-600">No vehicle data yet</p>
                  <p className="text-xs text-slate-400">Add vehicles to view distribution</p>
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={vehicleChart} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#0f172a" radius={[4, 4, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          ) : null}

          {config.showExpenseChart ? (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Expenses by Category</h3>
                  <p className="text-xs text-slate-500">Operational spending grouped by expense category</p>
                </div>
                <Link to="/expenses" className="text-xs font-medium text-slate-600 hover:text-slate-900">
                  View all
                </Link>
              </div>

              {expenseChart.length === 0 ? (
                <div className="flex h-56 flex-col items-center justify-center rounded-md border border-dashed border-slate-200 text-center">
                  <AlertTriangle className="h-5 w-5 text-slate-300" />
                  <p className="mt-1.5 text-xs font-medium text-slate-600">No expense data yet</p>
                  <p className="text-xs text-slate-400">Record expenses to view spending trends</p>
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={expenseChart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        formatter={(value) => [formatCurrency(value), 'Total']}
                        contentStyle={{
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="total" fill="#334155" radius={[4, 4, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

export default DashboardPage;
