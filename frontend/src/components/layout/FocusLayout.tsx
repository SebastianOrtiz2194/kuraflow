import React from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import './FocusLayout.css';

interface FocusLayoutProps {
  title: string;
  /** Where you are, in words: "Step 2 of 3". */
  position: string;
  total: number;
  /** Half a step counts as started. */
  done: number;
  leaveLabel: string;
  leaveTo: string;
  tone?: 'right' | 'mistake';
  /** What to do next. It stays at the bottom of the window. */
  actions: React.ReactNode;
  children: React.ReactNode;
}

/** Up to here each step has its own piece of the line. */
const MAX_PIECES = 10;

/** One thing at a time on the whole page: no menu, only a way out. */
export function FocusLayout({ title, position, total, done, leaveLabel, leaveTo, tone, actions, children }: FocusLayoutProps) {
  const router = useRouter();
  const pieces = total <= MAX_PIECES ? total : 1;
  const filled = (piece: number) => Math.min(Math.max((done / total) * pieces - piece, 0), 1) * 100;

  return (
    <div className="focus">
      <header className="focus-header">
        <button
          type="button"
          className="focus-leave"
          aria-label={leaveLabel}
          onClick={() => (window.history.length > 1 ? router.back() : router.push(leaveTo))}
        >
          <X size={24} aria-hidden="true" />
        </button>
        <h1>{title}</h1>
        <p>{position}</p>
        <div aria-hidden="true" className="focus-steps">
          {Array.from({ length: pieces }, (_, piece) => (
            <span key={piece}><span style={{ width: `${filled(piece)}%` }} /></span>
          ))}
        </div>
      </header>
      <div className="focus-stage">{children}</div>
      <footer className={`focus-footer ${tone ? `is-${tone}` : ''}`}>
        <div className="focus-actions">{actions}</div>
      </footer>
    </div>
  );
}
