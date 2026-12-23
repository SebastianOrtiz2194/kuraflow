import React, { useMemo } from 'react';
import './BadgeSeal.css';

/** A round seal with a wavy edge, like the paper seals on a certificate. */
function wavyEdge(waves = 14): string {
  const points = Array.from({ length: waves * 8 }, (_, i) => {
    const angle = (i / (waves * 8)) * Math.PI * 2;
    const radius = 46 + 2.6 * Math.cos(angle * waves);
    return `${(50 + radius * Math.sin(angle)).toFixed(1)} ${(50 - radius * Math.cos(angle)).toFixed(1)}`;
  });
  return `M${points.join('L')}z`;
}

/** What is written on a badge whose code has no number. */
const MARKS: Record<string, string> = {
  FIRST_LESSON: '1',
  MODULE_COMPLETE: '完',
  LEVEL_UP: '上',
  PERFECT_SCORE: '100%',
  QUICK_LEARNER: '速',
  SRS_MASTER: '50',
};

function markOf(code: string): string {
  const number = /_(\d+)$/.exec(code)?.[1];
  if (!number) return MARKS[code] ?? '★';
  return Number(number) >= 1000 ? `${Number(number) / 1000}k` : number;
}

/** The badges have no pictures: the colour is the kind of badge, and the number is how much it took. */
export function BadgeSeal({ code, category, size = 84 }: { code: string; category: string; size?: number }) {
  const edge = useMemo(() => wavyEdge(), []);
  const mark = markOf(code);
  return (
    <svg aria-hidden="true" className={`badge-seal is-${category.toLowerCase()}`} width={size} height={size} viewBox="0 0 100 100">
      <path d={edge} fill="currentColor" />
      <circle cx="50" cy="50" r="36" fill="none" stroke="var(--color-card)" strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" />
      <text x="50" y="50" dy=".36em" textAnchor="middle" fontSize={mark.length > 2 ? 24 : 34} fill="var(--color-card)">{mark}</text>
    </svg>
  );
}
