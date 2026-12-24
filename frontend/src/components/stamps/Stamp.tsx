import React from 'react';
import type { DayKind } from '@/lib/studyDays';
import { sleepingCat, snowStamp } from './stampArt';
import './Stamp.css';

/** Put it once on a page that shows inked stamps with texture. */
export function InkTexture() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="ink-texture">
      <filter id="ink" x="-6%" y="-6%" width="112%" height="112%">
        <feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="7" result="noise" />
        <feColorMatrix in="noise" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4.2 0 0 0 3.05" result="gaps" />
        <feComposite in="SourceGraphic" in2="gaps" operator="in" />
      </filter>
    </svg>
  );
}

function Rings({ outer = 3.6, inner = 1.8 }: { outer?: number; inner?: number }) {
  return (
    <>
      <circle cx="53" cy="53" r="49" fill="none" stroke="currentColor" strokeWidth={outer} />
      <circle cx="53" cy="53" r="41.5" fill="none" stroke="currentColor" strokeWidth={inner} />
    </>
  );
}

interface StampProps {
  kind: DayKind;
  /** The drawing of that weekday. */
  art: React.ReactNode;
  size: number;
  rotate?: number;
  texture?: boolean;
}

export function Stamp({ kind, art, size, rotate = 0, texture = false }: StampProps) {
  const inked = kind === 'studied' || kind === 'saved';
  return (
    <svg
      aria-hidden="true"
      className={`stamp stamp-${kind}`}
      width={size}
      height={size}
      viewBox="0 0 106 106"
      overflow="visible"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={inked && rotate ? { transform: `rotate(${rotate}deg)` } : undefined}
    >
      {inked && (
        <g filter={texture || kind === 'saved' ? 'url(#ink)' : undefined}>
          <Rings />
          {kind === 'saved' ? snowStamp : art}
        </g>
      )}
      {kind === 'rest' && sleepingCat}
      {kind === 'next' && (
        <>
          <circle cx="53" cy="53" r="50" className="stamp-dent" />
          {['light', 'shadow', 'base'].map(layer => (
            <g key={layer} className={`stamp-dent-${layer}`}>
              <Rings outer={4} inner={2} />
              {art}
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
