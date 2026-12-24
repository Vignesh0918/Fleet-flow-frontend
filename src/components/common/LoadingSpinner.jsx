import React from 'react';
import { Loader2 } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-10 w-10',
};

export function LoadingSpinner({ size = 'md', label = '', centered = false, className = '' }) {
  const spinnerSize = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  const content = (
    <div className={`inline-flex items-center gap-2.5 text-slate-600 ${className}`}>
      <Loader2 className={`${spinnerSize} animate-spin text-indigo-600`} aria-hidden="true" />
      {label ? <span className="text-sm font-medium">{label}</span> : null}
    </div>
  );

  if (centered) {
    return (
      <div className="flex w-full min-h-[200px] items-center justify-center p-6" role="status" aria-live="polite">
        {content}
      </div>
    );
  }

  return (
    <span role="status" aria-live="polite">
      {content}
    </span>
  );
}

export default LoadingSpinner;
