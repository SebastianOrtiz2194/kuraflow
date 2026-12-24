import React from 'react';
import Link from 'next/link';
import type { Course } from '@/lib/courses';
import { studyDays, todayOf, weekOf, type ActivityDay, type DayKind } from '@/lib/studyDays';
import { WEEKDAYS } from '@/lib/weekdays';
import { InkTexture, Stamp } from './Stamp';
import { japanStamps, sydneyStamps } from './stampArt';
import './WeekStamps.css';

export const stampsOf = (course: Course) => (course.place === 'japan' ? japanStamps : sydneyStamps);

export const KIND_WORDS: Record<DayKind, string> = {
  studied: 'studied',
  saved: 'saved by a freeze',
  rest: 'day off',
  next: 'still to come',
};

/** Real stamps are never quite straight. */
const TILT = [-8, 6, -5, 7, -6, 4, -7];

export function streakTitle(streak: number): string {
  return streak > 0 ? `${streak} day streak` : 'Start a streak today';
}

/** This week as a strip of stamps. It opens the stamp book. */
export function WeekStamps({ course, activity, streak }: { course: Course; activity: ActivityDay[]; streak: number }) {
  const today = todayOf(activity);
  const art = stampsOf(course);
  return (
    <section aria-label="Streak">
      <InkTexture />
      <Link href="/streak" className="week">
        <h2 className="week-title">{streakTitle(streak)}</h2>
        <ul aria-label="This week" className="week-strip">
          {studyDays(weekOf(today), activity, streak).map(({ date, kind }, i) => (
            <li key={date} className={`week-day ${kind === 'next' ? 'is-next' : ''} ${date === today ? 'is-today' : ''}`}>
              <span className="week-stamp"><Stamp kind={kind} art={art[i]} size={48} rotate={TILT[i]} texture /></span>
              <span>
                {WEEKDAYS[i].slice(0, 3)}
                <span className="sr-only">, {date === today && kind === 'next' ? 'today' : KIND_WORDS[kind]}</span>
              </span>
            </li>
          ))}
        </ul>
      </Link>
    </section>
  );
}
