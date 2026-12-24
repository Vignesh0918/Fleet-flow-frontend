import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  Loader2,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  createExpense,
  getExpenses,
  updateExpense,
} from '../../services/expenseService.js';
import { getVehicles } from '../../services/vehicleService.js';

const CATEGORIES = [
  'Fuel',
  'Maintenance',
  'Insurance',
  'Driver Allowance',
  'Toll Charges',
  'Parking',
  'Spare Parts',
  'Other Expenses',
];
const STATUS_FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'PAID'];
const APPROVE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']);

const EMPTY_FORM = {
  category: 'Toll Charges',
  amount: '',
  paymentMethod: 'UPI',
  invoiceNumber: '',
  expenseDate: '',
  vehicleId: '',
  description: '',
};

function extractList(res, key) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data?.[key])) return res.data[key];
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.[key])) return res[key];
  return [];
}

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function ExpensesPage() {
  const { userProfile } = useAuth();
  const toast = useToast();

  const canApprove = APPROVE_ROLES.has(String(userProfile?.role || '').toUpperCase());

  const [expenses, setExpenses] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getExpenses({ limit: 200 });
      setExpenses(extractList(res, 'expenses'));
    } catch (err) {
      setError(err?.message || 'Unable to load expenses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExpenses();
    getVehicles({ limit: 200 })
      .then((res) => setVehicles(extractList(res, 'vehicles')))
      .catch(() => {});
  }, [loadExpenses]);

  const counts = useMemo(() => {
    const c = { totalCount: expenses.length, pending: 0, approvedPaid: 0, totalSpend: 0 };
    expenses.forEach((e) => {
      const amt = Number(e.amount || 0);
      const st = String(e.expenseStatus || '').toUpperCase();
      c.totalSpend += amt;
      if (st === 'PENDING') c.pending += amt;
      if (st === 'APPROVED' || st === 'PAID') c.approvedPaid += amt;
    });
    return c;
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((e) => {
      const st = String(e.expenseStatus || '').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      if (!q) return true;
      return [e.category, e.invoiceNumber, e.description, e.paymentMethod]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [expenses, statusFilter, categoryFilter, searchQuery]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Please enter a valid positive amount.');
      return;
    }

    setSaving(true);
    try {
      await createExpense({
        category: form.category,
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod || undefined,
        invoiceNumber: form.invoiceNumber.trim() || undefined,
        expenseDate: form.expenseDate || undefined,
        vehicleId: form.vehicleId || undefined,
        description: form.description.trim() || undefined,
      });
      toast.success('Expense claim submitted.');
      setModalOpen(false);
      setForm(EMPTY_FORM);
      await loadExpenses();
    } catch (err) {
      toast.error(err?.message || 'Failed to submit expense.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (exp, nextStatus) => {
    const id = exp._id || exp.id;
    if (!id) return;
    setBusyId(id);
    try {
      await updateExpense(id, { expenseStatus: nextStatus });
      toast.success(`Expense marked as ${nextStatus}.`);
      await loadExpenses();
    } catch (err) {
      toast.error(err?.message || 'Failed to update expense status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expenses"
        subtitle="Submit expense claims, review invoices, approve payouts, and monitor spend."
        actions={
          <>
            <button
              type="button"
              onClick={loadExpenses}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY_FORM);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Expense
            </button>
          </>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Claims', value: counts.totalCount, icon: Receipt },
          { label: 'Pending Review', value: `₹${counts.pending.toLocaleString()}`, icon: Clock },
          { label: 'Approved / Paid', value: `₹${counts.approvedPaid.toLocaleString()}`, icon: CheckCircle2 },
          { label: 'Total Spend', value: `₹${counts.totalSpend.toLocaleString()}`, icon: IndianRupee },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{stat.value}</p>
              </div>
              <Icon className="h-4 w-4 shrink-0 text-slate-400" />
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
                statusFilter === st ? 'bg-white text-slate-900 ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice, description..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
            Loading expenses...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center">
            <AlertCircle className="h-5 w-5 text-rose-500" />
            <p className="text-xs font-medium text-slate-900">{error}</p>
            <button
              type="button"
              onClick={loadExpenses}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Try Again
            </button>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
            <Receipt className="h-6 w-6 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No expenses found</p>
            <p className="text-xs text-slate-400">Add an expense claim to start tracking spend.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Category / Description</th>
                  <th className="px-4 py-2.5">Invoice</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Status</th>
                  {canApprove && <th className="px-4 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredExpenses.map((exp) => {
                  const id = exp._id || exp.id;
                  const status = String(exp.expenseStatus || 'PENDING').toUpperCase();

                  return (
                    <tr key={id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-slate-900">{exp.category}</p>
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                          {exp.description || exp.paymentMethod || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="inline-block rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-xs text-slate-700">
                          {exp.invoiceNumber || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{formatDate(exp.expenseDate)}</td>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold tabular-nums text-slate-900">
                        ₹{Number(exp.amount || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={status} showDot />
                      </td>
                      {canApprove && (
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyId === id}
                                  onClick={() => handleStatusChange(exp, 'APPROVED')}
                                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === id}
                                  onClick={() => handleStatusChange(exp, 'REJECTED')}
                                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                              </>
                            )}
                            {status === 'APPROVED' && (
                              <button
                                type="button"
                                disabled={busyId === id}
                                onClick={() => handleStatusChange(exp, 'PAID')}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                Mark Paid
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

      {/* Add Expense Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="page-enter w-full max-w-xl rounded-lg border border-slate-200 bg-white">
            <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Add Expense Claim</h2>
                <p className="mt-0.5 text-xs text-slate-500">Submit a new operational expense for approval.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 px-4 py-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="input-field"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                    className="input-field"
                    placeholder="1500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                    className="input-field"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="FASTag">FASTag</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Invoice Number</label>
                  <input
                    type="text"
                    value={form.invoiceNumber}
                    onChange={(e) => setForm((p) => ({ ...p, invoiceNumber: e.target.value }))}
                    className="input-field"
                    placeholder="INV-1001"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Vehicle (Optional)</label>
                  <select
                    value={form.vehicleId}
                    onChange={(e) => setForm((p) => ({ ...p, vehicleId: e.target.value }))}
                    className="input-field"
                  >
                    <option value="">General expense</option>
                    {vehicles.map((v) => (
                      <option key={v._id || v.id} value={v._id || v.id}>
                        {v.registrationNumber}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Expense Date</label>
                  <input
                    type="date"
                    value={form.expenseDate}
                    onChange={(e) => setForm((p) => ({ ...p, expenseDate: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    className="input-field"
                    placeholder="Brief note about this expense..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Submit Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ExpensesPage;
