import React from 'react';
import './Sign.css';

export type StopState = 'done' | 'current' | 'ahead';

interface SignProps {
  text: string;
  state: StopState;
  /** The width of a small label. Without it, the sign stands by the track, with posts and a lamp, and grows with the picture. */
  width?: number;
}

function textSize(text: string): number {
  if (text.length === 1) return 25;
  if (text.length <= 4) return 19;
  return text.length === 5 ? 17 : 15;
}

/** A station sign with the character of a lesson. */
export function Sign({ text, state, width }: SignProps) {
  const standing = width === undefined;
  const size = textSize(text);
  return (
    <svg
      aria-hidden="true"
      className={`sign sign-${state} ${standing ? 'sign-standing' : ''}`}
      width={width}
      height={standing ? undefined : (width * 50) / 70}
      viewBox={standing ? '0 0 72 77' : '1 10 70 50'}
      overflow="visible"
    >
      {standing && (
        <>
          <path d="M15 57V74M57 57V74" stroke="var(--color-post)" strokeWidth="4" />
          <path d="M9 74H21M51 74H63" stroke="var(--color-ground)" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
        </>
      )}
      <rect className="sign-board" x="3" y="12" width="66" height="46" rx="7" />
      <path className="sign-line" d="M4 49H68V51Q68 57 62 57H10Q4 57 4 51z" />
      <rect className="sign-stop" x="31" y="48" width="10" height="10" rx="1.5" />
      <text x="36" y={size === 25 ? 40 : 37.5} textAnchor="middle" fontSize={size}>{text}</text>
      {standing && (
        <>
          <path d="M36 12V4" stroke="var(--color-post)" strokeWidth="2" />
          {state !== 'ahead' && (
            <g fill="var(--color-lamp)">
              <circle cx="36" cy="4" r="11" opacity=".28" />
              <circle cx="36" cy="4" r="6.5" opacity=".45" />
            </g>
          )}
          <path d="M29.5 3Q36 -6 42.5 3z" fill="var(--color-post)" />
          <circle cx="36" cy="4.5" r="2.8" fill={state === 'ahead' ? 'var(--color-lamp-off)' : 'var(--color-lamp)'} />
        </>
      )}
    </svg>
  );
}
