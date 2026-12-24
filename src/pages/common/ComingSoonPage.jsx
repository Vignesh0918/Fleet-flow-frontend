import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, Layers } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export function ComingSoonPage({ moduleName = 'Module', phase = 'Phase 2' }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/15">
        <Layers className="h-7 w-7" aria-hidden="true" />
      </div>

      <StatusBadge status="PENDING" label={`Scheduled for ${phase}`} showDot className="mb-3" />

      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{moduleName}</h1>

      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
        The <span className="font-medium text-slate-800">{moduleName}</span> module is not part of Phase 1. It is
        scheduled for implementation in <span className="font-medium text-slate-800">{phase}</span> once the core
        authentication, role-based access control, and infrastructure shell are approved.
      </p>

      <div className="mt-6 flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2 text-xs text-slate-500 ring-1 ring-inset ring-slate-200">
        <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <span>No placeholder data is displayed before live backend endpoints are connected.</span>
      </div>

      <Link
        to="/dashboard"
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Dashboard
      </Link>
    </div>
  );
}

export default ComingSoonPage;
