import React, { useId } from 'react';
import type { Course } from '@/lib/courses';

function TrainLine({ ahead = false }: { ahead?: boolean }) {
  const pattern = useId();
  const tone = (name: string) => `var(--color-${name}${ahead ? '-ahead' : ''})`;
  return (
    <svg width="100%" height="22" style={{ opacity: ahead ? 'var(--opacity-track-ahead)' : 1 }}>
      <defs>
        <pattern id={pattern} width="13" height="22" patternUnits="userSpaceOnUse">
          <path d="M3 3.5H9.5L10.5 13H2z" fill={tone('sleeper')} />
          <path d="M2 13H10.5V16.5H2z" fill={tone('sleeper-shade')} />
        </pattern>
      </defs>
      <rect width="100%" height="22" fill={`url(#${pattern})`} />
      <rect y="4" width="100%" height="1.8" fill={tone('rail')} />
      <rect y="10" width="100%" height="3" fill={tone('rail')} />
      <rect y="10" width="100%" height="1" fill={tone('rail-shine')} />
    </svg>
  );
}

function FerryLine({ ahead = false }: { ahead?: boolean }) {
  const pattern = useId();
  const wave = 'M-12 11q6 -4 12 0t12 0t12 0t12 0t12 0t12 0';
  return (
    <svg width="100%" height="22">
      <defs>
        {ahead ? (
          <pattern id={pattern} width="20" height="22" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="11" r="3.6" fill="var(--color-buoy)" stroke="var(--color-buoy-line)" strokeWidth="1.8" />
          </pattern>
        ) : (
          <pattern id={pattern} width="48" height="22" patternUnits="userSpaceOnUse">
            <path d={wave} fill="none" stroke="var(--color-foam)" strokeWidth="8" opacity=".9" />
            <path d={wave} fill="none" stroke="var(--color-rail)" strokeWidth="3" />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="22" fill={`url(#${pattern})`} />
    </svg>
  );
}

/** The rails of the train, or the water behind the ferry and the buoys ahead of it. */
export function RouteLine({ course, ahead }: { course: Course; ahead?: boolean }) {
  return course.vehicle === 'train' ? <TrainLine ahead={ahead} /> : <FerryLine ahead={ahead} />;
}
