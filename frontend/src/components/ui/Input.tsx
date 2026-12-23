import React, { type InputHTMLAttributes, useId } from 'react';
import './Input.css';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Under the box, before anything goes wrong. */
  hint?: string;
  /** Next to the label, like a link for a lost password. */
  aside?: React.ReactNode;
}

export function Input({ label, hint, aside, ...props }: InputProps) {
  const id = useId();
  return (
    <div className="input">
      <div className="input-top">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && <p id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}
