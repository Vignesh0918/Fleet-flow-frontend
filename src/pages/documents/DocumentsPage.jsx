import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  FileWarning,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/ToastContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  deleteDocument,
  downloadDocument,
  getDocuments,
  uploadDocument,
} from '../../services/documentService.js';

const ENTITY_TYPES = ['ALL', 'VEHICLE', 'DRIVER', 'FUEL', 'MAINTENANCE', 'EXPENSE', 'COMPANY'];
const DOCUMENT_TYPES = [
  'RC',
  'Insurance',
  'Pollution Certificate',
  'Fitness Certificate',
  'Permit',
  'Driving Licence',
  'Identity Proof',
  'Fuel Receipt',
  'Maintenance Invoice',
  'Expense Invoice',
  'Other',
];
const MANAGE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'ACCOUNTANT']);

function extractList(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data?.documents)) return res.data.documents;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.documents)) return res.documents;
  return [];
}

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatSize(bytes) {
  if (!bytes || Number.isNaN(Number(bytes))) return '—';
  const b = Number(bytes);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function getExpiryState(expiryDate) {
  if (!expiryDate) return 'NONE';
  const d = new Date(expiryDate);
  if (Number.isNaN(d.getTime())) return 'NONE';
  const diffDays = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return 'EXPIRED';
  if (diffDays <= 30) return 'EXPIRING';
  return 'VALID';
}

export function DocumentsPage() {
  const { userProfile } = useAuth();
  const toast = useToast();

  const canManage = MANAGE_ROLES.has(String(userProfile?.role || '').toUpperCase());

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [entityFilter, setEntityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    entityType: 'VEHICLE',
    documentType: 'RC',
    issueDate: '',
    expiryDate: '',
  });

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDocuments({ limit: 200 });
      setDocuments(extractList(res));
    } catch (err) {
      setError(err?.message || 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const counts = useMemo(() => {
    const c = { total: documents.length, active: 0, expiring: 0, expired: 0 };
    documents.forEach((doc) => {
      const state = getExpiryState(doc.expiryDate);
      if (state === 'EXPIRED') c.expired += 1;
      else if (state === 'EXPIRING') c.expiring += 1;
      else c.active += 1;
    });
    return c;
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      const et = String(doc.entityType || '').toUpperCase();
      if (entityFilter !== 'ALL' && et !== entityFilter) return false;
      if (!q) return true;
      return [doc.fileName, doc.documentType, doc.entityType]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [documents, entityFilter, searchQuery]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please select a file (PDF, JPG, JPEG, or PNG).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be 10 MB or smaller.');
      return;
    }

    const fd = new FormData();
    fd.append('file', file);
    fd.append('entityType', form.entityType);
    fd.append('documentType', form.documentType);
    if (form.issueDate) fd.append('issueDate', form.issueDate);
    if (form.expiryDate) fd.append('expiryDate', form.expiryDate);

    setUploading(true);
    try {
      await uploadDocument(fd);
      toast.success('Document uploaded successfully.');
      setUploadOpen(false);
      setFile(null);
      setForm({ entityType: 'VEHICLE', documentType: 'RC', issueDate: '', expiryDate: '' });
      await loadDocuments();
    } catch (err) {
      toast.error(err?.message || 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc) => {
    const id = doc._id || doc.id;
    setBusyId(id);
    try {
      await downloadDocument(id, doc.fileName || 'document');
    } catch (err) {
      toast.error(err?.message || 'Failed to download document.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (doc) => {
    const id = doc._id || doc.id;
    setBusyId(id);
    try {
      await deleteDocument(id);
      toast.success('Document deleted.');
      await loadDocuments();
    } catch (err) {
      toast.error(err?.message || 'Failed to delete document.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Documents"
        subtitle="Securely store RC, insurance, licences, permits, and receipts with expiry tracking."
        actions={
          <>
            <button
              type="button"
              onClick={loadDocuments}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Document
            </button>
          </>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Documents', value: counts.total, icon: FileText },
          { label: 'Valid / Active', value: counts.active, icon: CheckCircle2 },
          { label: 'Expiring (≤ 30d)', value: counts.expiring, icon: AlertTriangle },
          { label: 'Expired', value: counts.expired, icon: FileWarning },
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
          {ENTITY_TYPES.map((et) => (
            <button
              key={et}
              type="button"
              onClick={() => setEntityFilter(et)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                entityFilter === et ? 'bg-white text-slate-900 ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {et}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search file name or type..."
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
            Loading documents...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center">
            <AlertCircle className="h-5 w-5 text-rose-500" />
            <p className="text-xs font-medium text-slate-900">{error}</p>
            <button
              type="button"
              onClick={loadDocuments}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Try Again
            </button>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
            <FileText className="h-6 w-6 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No documents found</p>
            <p className="text-xs text-slate-400">Upload PDF, JPG, JPEG, or PNG files up to 10 MB.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">File</th>
                  <th className="px-4 py-2.5">Entity / Type</th>
                  <th className="px-4 py-2.5">Size</th>
                  <th className="px-4 py-2.5">Expiry</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredDocs.map((doc) => {
                  const id = doc._id || doc.id;
                  const expState = getExpiryState(doc.expiryDate);
                  return (
                    <tr key={id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                          <p className="max-w-xs truncate font-medium text-slate-900">
                            {doc.fileName}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="inline-block rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-medium text-slate-700">
                          {doc.entityType}
                        </span>
                        <p className="mt-0.5 text-slate-500">{doc.documentType}</p>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-600">
                        {formatSize(doc.fileSize)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`font-medium ${
                            expState === 'EXPIRED'
                              ? 'text-rose-600'
                              : expState === 'EXPIRING'
                                ? 'text-amber-600'
                                : 'text-slate-600'
                          }`}
                        >
                          {formatDate(doc.expiryDate)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge
                          status={expState === 'EXPIRED' ? 'EXPIRED' : expState === 'EXPIRING' ? 'EXPIRING' : 'ACTIVE'}
                          label={expState === 'EXPIRING' ? 'EXPIRING SOON' : undefined}
                          showDot
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === id}
                            onClick={() => handleDownload(doc)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </button>
                          {canManage && (
                            <button
                              type="button"
                              disabled={busyId === id}
                              onClick={() => handleDelete(doc)}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="page-enter w-full max-w-lg rounded-lg border border-slate-200 bg-white">
            <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Upload Document</h2>
                <p className="mt-0.5 text-xs text-slate-500">PDF, JPG, JPEG, or PNG (max 10 MB).</p>
              </div>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 px-4 py-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Entity Type</label>
                  <select
                    value={form.entityType}
                    onChange={(e) => setForm((p) => ({ ...p, entityType: e.target.value }))}
                    className="input-field"
                  >
                    {ENTITY_TYPES.filter((e) => e !== 'ALL').map((e) => (
                      <option key={e} value={e}>{e}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Document Type</label>
                  <select
                    value={form.documentType}
                    onChange={(e) => setForm((p) => ({ ...p, documentType: e.target.value }))}
                    className="input-field"
                  >
                    {DOCUMENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Issue Date</label>
                  <input
                    type="date"
                    value={form.issueDate}
                    onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Expiry Date</label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) => setForm((p) => ({ ...p, expiryDate: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Select File *</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    required
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DocumentsPage;
