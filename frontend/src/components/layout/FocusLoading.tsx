import React from 'react';
import './FocusLoading.css';
import '@/app/skeleton.css';

export function FocusLoading({ label }: { label: string }) {
  return (
    <div className="focus-loading" role="status">
      <span className="sr-only">{label}</span>
      <div className="skeleton" />
      <div className="skeleton" />
    </div>
  );
}
