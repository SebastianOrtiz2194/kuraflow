import React from 'react';
import './Segments.css';

interface SegmentsProps<T extends string> {
  label: string;
  options: readonly { id: T; label: string; icon?: React.ReactNode }[];
  value: T;
  onChange: (id: T) => void;
}

/** Two or more buttons in one strip. One of them is always on. */
export function Segments<T extends string>({ label, options, value, onChange }: SegmentsProps<T>) {
  return (
    <div role="group" aria-label={label} className="segments">
      {options.map(option => (
        <button key={option.id} type="button" aria-pressed={option.id === value} onClick={() => onChange(option.id)}>
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}
