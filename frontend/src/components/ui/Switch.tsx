import React, { useId } from 'react';
import './Switch.css';

interface SwitchProps {
  label: string;
  text: string;
  isOn: boolean;
  isBusy?: boolean;
  onChange: (isOn: boolean) => void;
}

/** A line with a name, what it does, and a switch. The whole line can be clicked. */
export function Switch({ label, text, isOn, isBusy = false, onChange }: SwitchProps) {
  const id = useId();
  return (
    <div className="switch-line">
      <label htmlFor={id}>
        <strong>{label}</strong>
        <span id={`${id}-text`}>{text}</span>
      </label>
      <button id={id} type="button" role="switch" className="switch" aria-checked={isOn} aria-label={label}
        aria-describedby={`${id}-text`} aria-busy={isBusy} onClick={() => !isBusy && onChange(!isOn)} />
    </div>
  );
}
