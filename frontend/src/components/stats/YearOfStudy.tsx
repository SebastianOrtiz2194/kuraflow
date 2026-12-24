'use client';

import React, { useState } from 'react';
import { lastWeeks, monthStarts, monthTotals, weeksOf } from '@/lib/activityYear';
import type { ActivityDay } from '@/lib/studyDays';
import { useIsPhone } from '@/lib/useMediaQuery';
import './YearOfStudy.css';

const PHONE_WEEKS = 20;
const LEVELS = [0, 1, 2, 3, 4];

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' }).replace(',', '');

const plural = (count: number, word: string) => `${count.toLocaleString('en')} ${word}${count === 1 ? '' : 's'}`;

/** One square for each day. The more XP, the more ink. */
export function YearOfStudy({ activity }: { activity: ActivityDay[] }) {
  const isPhone = useIsPhone();
  const [pointed, setPointed] = useState<{ week: number; day: number } | null>(null);

  const shown = isPhone ? lastWeeks(activity, PHONE_WEEKS) : activity;
  const weeks = weeksOf(shown);
  const months = monthTotals(activity);
  const studied = shown.filter(day => day.count > 0).length;
  const summary = `${plural(studied, 'study day')} in the last ${isPhone ? `${PHONE_WEEKS} weeks` : 'year'}`;
  const pointedDay = pointed && weeks[pointed.week]?.[pointed.day];

  const point = (event: React.PointerEvent) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-week]');
    setPointed(cell && { week: Number(cell.dataset.week), day: Number(cell.dataset.day) });
  };

  return (
    <section className="year" aria-labelledby="year-title">
      <div className="year-heading">
        <h2 id="year-title">Study days</h2>
        <p>{summary}</p>
      </div>

      <div className="year-chart" style={{ '--weeks': weeks.length } as React.CSSProperties}>
        <div aria-hidden="true" className="year-months">
          {monthStarts(weeks).map(({ month, week }) => (
            <span key={month} style={{ gridColumnStart: week + 1 }}>{format(`${month}-01`, { month: 'short' })}</span>
          ))}
        </div>
        <div aria-hidden="true" className="year-weekdays"><span>Mon</span><span>Wed</span><span>Fri</span></div>
        <div role="img" aria-label={summary} className="year-days" onPointerOver={point} onPointerLeave={() => setPointed(null)}>
          {weeks.map((days, week) => days.map((day, i) => (
            day && <span key={day.date} data-week={week} data-day={i} data-level={day.level} style={{ gridArea: `${i + 1} / ${week + 1}` }} />
          )))}
          {pointed && pointedDay && (
            <div
              className={`year-tip ${pointed.week > weeks.length / 2 ? 'is-left' : ''}`}
              style={{ gridArea: `${pointed.day + 1} / ${pointed.week + 1}` }}
            >
              <strong>{pointedDay.count > 0 ? `${pointedDay.xp} XP` : 'Day off'}</strong>
              <span>{format(pointedDay.date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            </div>
          )}
        </div>
      </div>

      <div className="year-foot">
        {months.length > 0 ? <details>
          <summary>See each month</summary>
          <table>
            <thead><tr><th scope="col">Month</th><th scope="col">Study days</th><th scope="col">XP</th></tr></thead>
            <tbody>
              {months.map(({ month, days, xp }) => (
                <tr key={month}>
                  <th scope="row">{format(`${month}-01`, { month: 'long', year: 'numeric' })}</th>
                  <td>{days}</td>
                  <td>{xp.toLocaleString('en')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details> : <p className="year-empty">Your first lesson puts the first stamp here.</p>}
        <p aria-hidden="true" className="year-legend">
          Less XP {LEVELS.map(level => <span key={level} data-level={level} />)} More XP
        </p>
      </div>
    </section>
  );
}
