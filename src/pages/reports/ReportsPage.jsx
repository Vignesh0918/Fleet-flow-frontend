import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Calendar,
  Download,
  FileWarning,
  Fuel,
  IndianRupee,
  Loader2,
  Receipt,
  RefreshCw,
  Route,
  Truck,
  Users,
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
import { useToast } from '../../components/common/ToastContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import {
  getDashboardReport,
  getExpenseReport,
  getFuelReport,
  getMaintenanceReport,
  getTripReport,
  getVehicleReport,
} from '../../services/reportService.js';

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3, roles: null },
  { id: 'vehicles', label: 'Vehicles', icon: Truck, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'VIEWER'] },
  { id: 'trips', label: 'Trips', icon: Route, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'DRIVER', 'VIEWER'] },
  { id: 'expenses', label: 'Expenses', icon: Receipt, roles: ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'VIEWER'] },
  { id: 'fuel', label: 'Fuel', icon: Fuel, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'ACCOUNTANT', 'VIEWER'] },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench, roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'MAINTENANCE_STAFF', 'VIEWER'] },
];

function downloadCsv(filename, rows) {
  if (!rows || rows.length === 0) return false;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

function ChartCard({ title, subtitle, data, dataKey, xKey = 'name', color = '#4f46e5', formatter }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <div className="mb-3 border-b border-slate-100 pb-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      {!data || data.length === 0 ? (
        <div className="flex h-60 flex-col items-center justify-center rounded-md border border-dashed border-slate-200 text-center">
          <BarChart3 className="h-5 w-5 text-slate-300" />
          <p className="mt-1.5 text-xs font-medium text-slate-600">No data for this range</p>
          <p className="text-xs text-slate-400">Adjust your date filter or add records.</p>
        </div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={formatter}
                contentStyle={{
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                  boxShadow: 'none',
                }}
              />
              <Bar dataKey={dataKey} fill={color} radius={[4, 4, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{value}</p>
      </div>
      <Icon className="h-4 w-4 shrink-0 text-slate-400" />
    </div>
  );
}

export function ReportsPage() {
  const { userProfile } = useAuth();
  const toast = useToast();
  const role = String(userProfile?.role || '').toUpperCase();
  const visibleTabs = TABS.filter((t) => !t.roles || t.roles.includes(role));
  const [activeTab, setActiveTab] = useState('overview');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedParams, setAppliedParams] = useState({});

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let res;
      if (activeTab === 'overview') res = await getDashboardReport(appliedParams);
      else if (activeTab === 'vehicles') res = await getVehicleReport(appliedParams);
      else if (activeTab === 'trips') res = await getTripReport(appliedParams);
      else if (activeTab === 'expenses') res = await getExpenseReport(appliedParams);
      else if (activeTab === 'fuel') res = await getFuelReport(appliedParams);
      else res = await getMaintenanceReport(appliedParams);
      setData(res?.data || null);
    } catch (err) {
      setError(err?.message || 'Unable to load report data.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [activeTab, appliedParams]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    setAppliedParams(params);
  };

  const handleClearFilter = () => {
    setStartDate('');
    setEndDate('');
    setAppliedParams({});
  };

  const handleExport = () => {
    let rows = [];
    if (activeTab === 'overview' && data) rows = [data];
    else if (activeTab === 'vehicles') rows = data?.byStatus || [];
    else if (activeTab === 'trips') rows = data?.byStatus || [];
    else if (activeTab === 'expenses') rows = data?.byCategory || [];
    else if (activeTab === 'fuel' && data) rows = [data];
    else if (activeTab === 'maintenance') rows = data?.byStatus || [];

    if (downloadCsv(`fleetflow-${activeTab}-report.csv`, rows)) {
      toast.success(`Exported ${activeTab} report as CSV.`);
    } else {
      toast.info('No report data available to export.');
    }
  };

  const currencyFmt = (val) => [`₹${Number(val || 0).toLocaleString()}`, 'Amount'];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Analyze fleet utilization, trips, fuel efficiency, maintenance, and spending."
        actions={
          <>
            <button
              type="button"
              onClick={loadReport}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </>
        }
      />

      {/* Tabs + Date Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-1 rounded-md bg-slate-100 p-0.5">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${activeTab === t.id ? 'bg-white text-slate-900 ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleApplyFilter} className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            Range:
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 focus:border-slate-400 focus:bg-white focus:outline-none"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 focus:border-slate-400 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Apply
          </button>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={handleClearFilter}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Report Content */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-16 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
          Generating report...
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white py-16 text-center">
          <AlertCircle className="h-5 w-5 text-rose-500" />
          <p className="text-xs font-medium text-slate-900">{error}</p>
          <button
            type="button"
            onClick={loadReport}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Try Again
          </button>
        </div>
      ) : activeTab === 'overview' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Total Vehicles" value={data?.totalVehicles ?? 0} icon={Truck} />
          <StatCard label="Total Drivers" value={data?.totalDrivers ?? 0} icon={Users} />
          <StatCard label="Total Trips" value={data?.totalTrips ?? 0} icon={Route} />
          <StatCard label="Active Maintenance" value={data?.activeMaintenance ?? 0} icon={Wrench} />
          <StatCard label="Pending Expenses" value={data?.pendingExpenses ?? 0} icon={Receipt} />
          <StatCard label="Expiring Docs (30d)" value={data?.expiringDocuments ?? 0} icon={FileWarning} />
        </div>
      ) : activeTab === 'vehicles' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StatCard label="Total Vehicles" value={data?.total ?? 0} icon={Truck} />
            <StatCard label="Status Categories" value={(data?.byStatus || []).length} icon={BarChart3} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              title="Vehicles by Status"
              subtitle="Operational status breakdown"
              data={(data?.byStatus || []).map((r) => ({ name: String(r.status || '').replace(/_/g, ' '), count: r.count }))}
              dataKey="count"
              color="#4f46e5"
            />
            <ChartCard
              title="Vehicles by Fuel Type"
              subtitle="Fleet energy distribution"
              data={(data?.byFuelType || []).map((r) => ({ name: r.fuelType || 'Other', count: r.count }))}
              dataKey="count"
              color="#0ea5e9"
            />
          </div>
        </div>
      ) : activeTab === 'trips' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StatCard label="Total Trips" value={data?.totalTrips ?? data?.total ?? 0} icon={Route} />
            <StatCard label="Total Distance" value={`${Number(data?.totalDistance || 0).toLocaleString()} km`} icon={Truck} />
          </div>
          <ChartCard
            title="Trips by Status"
            subtitle="Dispatch completion overview"
            data={(data?.byStatus || []).map((r) => ({ name: String(r.status || '').replace(/_/g, ' '), count: r.count }))}
            dataKey="count"
            color="#10b981"
          />
        </div>
      ) : activeTab === 'expenses' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StatCard label="Total Expense Records" value={data?.totalExpenses ?? data?.count ?? 0} icon={Receipt} />
            <StatCard label="Total Spend" value={`₹${Number(data?.totalAmount || 0).toLocaleString()}`} icon={IndianRupee} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              title="Expenses by Category"
              subtitle="Spend distribution across categories"
              data={(data?.byCategory || []).map((r) => ({ name: r.category || 'Other', total: Number(r.totalAmount ?? r.total ?? 0) }))}
              dataKey="total"
              color="#0ea5e9"
              formatter={currencyFmt}
            />
            <ChartCard
              title="Expenses by Status"
              subtitle="Approval workflow breakdown"
              data={(data?.byStatus || []).map((r) => ({ name: String(r.status || '').replace(/_/g, ' '), total: Number(r.totalAmount ?? r.total ?? 0) }))}
              dataKey="total"
              color="#f59e0b"
              formatter={currencyFmt}
            />
          </div>
        </div>
      ) : activeTab === 'fuel' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Total Fuel Quantity" value={`${Number(data?.totalQuantity || 0).toLocaleString()} L`} icon={Fuel} />
          <StatCard label="Total Fuel Cost" value={`₹${Number(data?.totalCost || 0).toLocaleString()}`} icon={IndianRupee} />
          <StatCard label="Avg Price / Litre" value={`₹${Number(data?.averagePricePerLitre || 0).toFixed(2)}`} icon={BarChart3} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="Parts Cost" value={`₹${Number(data?.partsCost ?? data?.totalPartsCost ?? 0).toLocaleString()}`} icon={Wrench} />
            <StatCard label="Labour Cost" value={`₹${Number(data?.labourCost ?? data?.totalLabourCost ?? 0).toLocaleString()}`} icon={Users} />
            <StatCard label="Total Maintenance Cost" value={`₹${Number(data?.totalCost || 0).toLocaleString()}`} icon={IndianRupee} />
          </div>
          <ChartCard
            title="Maintenance by Status"
            subtitle="Service request status overview"
            data={(data?.byStatus || []).map((r) => ({ name: String(r.status || '').replace(/_/g, ' '), count: r.count }))}
            dataKey="count"
            color="#f59e0b"
          />
        </div>
      )}
    </div>
  );
}

export default ReportsPage;
