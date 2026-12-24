'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Course } from '@/lib/courses';
import { addMonths, monthDays, studyDays, todayOf, weekdayOf, type ActivityDay, type DayKind } from '@/lib/studyDays';
import { JAPANESE_WEEKDAYS, WEEKDAYS } from '@/lib/weekdays';
import { Stamp } from './Stamp';
import { KIND_WORDS, stampsOf } from './WeekStamps';

const LEGEND: { kind: DayKind; label: string }[] = [
  { kind: 'studied', label: 'Studied' },
  { kind: 'saved', label: 'Saved' },
  { kind: 'rest', label: 'Day off' },
  { kind: 'next', label: 'To come' },
];

const monthName = (month: string, withYear: boolean) =>
  new Date(`${month}-01T00:00:00Z`)
    .toLocaleDateString('en-GB', { month: 'long', year: withYear ? 'numeric' : undefined, timeZone: 'UTC' });

/** One month of stamps. You can go back as far as the activity goes. */
export function MonthStamps({ course, activity, streak }: { course: Course; activity: ActivityDay[]; streak: number }) {
  const today = todayOf(activity);
  const thisMonth = today.slice(0, 7);
  const firstMonth = (activity[0]?.date ?? today).slice(0, 7);
  const [month, setMonth] = useState(thisMonth);

  const art = stampsOf(course);
  const days = studyDays(monthDays(month), activity, streak);
  const empty = weekdayOf(days[0].date);
  const title = monthName(month, month.slice(0, 4) !== thisMonth.slice(0, 4));

  return (
    <section className="month" aria-labelledby="month-title">
      <div className="month-heading">
        <h2 id="month-title" aria-live="polite">{title}</h2>
        <button
          type="button"
          className="month-step"
          aria-label="Month before"
          disabled={month <= firstMonth}
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="month-step"
          aria-label="Month after"
          disabled={month >= thisMonth}
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="month-weekdays" aria-hidden="true">
        {WEEKDAYS.map((name, i) => (
          <span key={name}>
            {course.place === 'japan' && <span lang="ja">{JAPANESE_WEEKDAYS[i].kanji} </span>}
            {name.slice(0, 3)}
          </span>
        ))}
      </div>

      <ol className="month-days" aria-label={`${title} stamps`}>
        {days.map(({ date, kind }, i) => {
          const day = Number(date.slice(8));
          return (
            <li
              key={date}
              className={`month-day ${kind === 'next' ? 'is-next' : ''} ${date === today ? 'is-today' : ''}`}
              style={i === 0 ? { gridColumnStart: empty + 1 } : undefined}
            >
              <Stamp kind={kind} art={art[weekdayOf(date)]} size={kind === 'studied' ? 38 : 36} rotate={((day * 3) % 7) * 2 - 6} />
              <span>
                <span className="sr-only">{WEEKDAYS[weekdayOf(date)]} </span>
                {day}
                <span className="sr-only">, {date === today && kind === 'next' ? 'today' : KIND_WORDS[kind]}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <ul className="month-legend" aria-label="What the stamps mean">
        {LEGEND.map(({ kind, label }) => (
          <li key={kind}>
            <Stamp kind={kind} art={art[2]} size={24} />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
