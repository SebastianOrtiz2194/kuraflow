import React, { useId } from 'react';
import { initialsOf } from '@/lib/names';

/** The name is always next to it, so screen readers skip the letters. */
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const gradient = useId();
  return (
    <svg aria-hidden="true" className="flex-none" width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2=".35" y2="1">
          <stop offset="0" stopColor="var(--color-tile-top)" />
          <stop offset=".5" stopColor="var(--color-tile-middle)" />
          <stop offset="1" stopColor="var(--color-tile-bottom)" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="38" fill={`url(#${gradient})`} />
      <text x="50" y="50" dy=".35em" textAnchor="middle" fontSize="38" fontWeight="700" fontFamily="var(--font-title)" fill="currentColor">
        {initialsOf(name)}
      </text>
    </svg>
  );
}
