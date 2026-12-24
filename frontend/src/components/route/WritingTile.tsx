import React, { useId } from 'react';
import type { Course } from '@/lib/courses';

/** A square with very round sides. */
function pebble(x: number, y: number, size: number): string {
  const half = size / 2;
  const reach = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / 3.1) * half;
  const points = Array.from({ length: 72 }, (_, i) => {
    const angle = (i * Math.PI) / 36;
    return `${(x + half + reach(Math.cos(angle))).toFixed(1)} ${(y + half + reach(Math.sin(angle))).toFixed(1)}`;
  });
  return `M${points.join('L')}z`;
}

/** Practice paper: a square with a cross for characters, and writing lines for words. */
function Paper({ text, course, x, y, size, strength, fill }: {
  text: string;
  course: Course['code'];
  x: number;
  y: number;
  size: number;
  strength: number;
  fill: string;
}) {
  const left = x + size * 0.09;
  const right = x + size * 0.91;
  const middle = x + size / 2;

  if (course === 'ja') {
    const letter = size * (text.length === 1 ? 0.74 : 0.4);
    return (
      <>
        <path d={pebble(x, y, size)} fill={fill} />
        <path
          d={`M${middle} ${y + size * 0.09}V${y + size * 0.91}M${left} ${y + size / 2}H${right}`}
          stroke="currentColor"
          strokeOpacity=".2"
          strokeWidth="1.5"
          strokeDasharray="4 7"
          strokeLinecap="round"
        />
        <text x={middle} y={y + size / 2 + letter * 0.37} textAnchor="middle" fontSize={letter} opacity={strength}>
          {text}
        </text>
      </>
    );
  }

  const letter = size * Math.min(0.345, 1.75 / text.length);
  const base = y + size * 0.62;
  const guide = (height: number, dashed = false) => (
    <path
      d={`M${left} ${height}H${right}`}
      stroke="currentColor"
      strokeOpacity=".24"
      strokeWidth="1.5"
      strokeDasharray={dashed ? '4 7' : undefined}
      strokeLinecap="round"
    />
  );
  return (
    <>
      <path d={pebble(x, y, size)} fill={fill} />
      {guide(base)}
      {guide(base - letter * 0.53, true)}
      {guide(base - letter * 0.8)}
      <text x={middle} y={base} textAnchor="middle" fontSize={letter} opacity={strength}>{text}</text>
    </>
  );
}

interface WritingTileProps {
  text: string;
  course: Course['code'];
  /** Adds two smaller tiles where the writing fades in. */
  practice?: boolean;
  className?: string;
}

/** The character or the word of a lesson. It is decoration: the title next to it says the same. */
export function WritingTile({ text, course, practice = false, className = '' }: WritingTileProps) {
  const gradient = useId();
  const fill = `url(#${gradient})`;
  return (
    <svg
      aria-hidden="true"
      className={`writing-tile ${className}`}
      viewBox={practice ? '-3 -3 356 246' : '-3 -3 246 246'}
      fill="currentColor"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2=".35" y2="1">
          <stop offset="0" stopColor="var(--color-tile-top)" />
          <stop offset=".5" stopColor="var(--color-tile-middle)" />
          <stop offset="1" stopColor="var(--color-tile-bottom)" />
        </linearGradient>
      </defs>
      <Paper text={text} course={course} x={0} y={0} size={240} strength={1} fill={fill} />
      {practice && (
        <>
          <Paper text={text} course={course} x={243} y={104} size={104} strength={0.42} fill={fill} />
          <Paper text={text} course={course} x={262} y={30} size={62} strength={0.16} fill={fill} />
        </>
      )}
    </svg>
  );
}
