import React from 'react';
import { CatFace } from '@/components/brand/Cat';
import type { Course } from '@/lib/courses';
import { weekdayOf, type StudyDay } from '@/lib/studyDays';
import { ENGLISH_WEEKDAY_FACTS, japaneseDate, JAPANESE_WEEKDAYS, kanjiNumber, WEEKDAYS } from '@/lib/weekdays';
import { Stamp } from './Stamp';
import { stampsOf } from './WeekStamps';

interface PageProps {
  course: Course;
  today: StudyDay;
  streak: number;
}

/** A stamp book like the ones for temples and stations: the day in brush letters over the stamp. */
function JapanesePage({ course, today, streak }: PageProps) {
  const weekday = weekdayOf(today.date);
  return (
    <div className="book-page book-page-japan" lang="ja" aria-hidden="true">
      <span className="book-streak">{streak > 0 ? `連続${kanjiNumber(streak)}日` : '休日'}</span>
      <span className="book-date">{japaneseDate(today.date)}</span>
      <span className="book-stamp"><Stamp kind={today.kind} art={stampsOf(course)[weekday]} size={164} rotate={-6} texture /></span>
      <span className="book-kanji">{JAPANESE_WEEKDAYS[weekday].kanji}</span>
      <svg className="book-seal" width="34" height="34" viewBox="-20 -18 140 140">
        <CatFace small />
      </svg>
    </div>
  );
}

function PostageStamp() {
  const holes = [
    ...Array.from({ length: 9 }, (_, i) => [8 * i + 4, 0]),
    ...Array.from({ length: 9 }, (_, i) => [8 * i + 4, 86]),
    ...Array.from({ length: 11 }, (_, i) => [0, 7.8 * i + 4]),
    ...Array.from({ length: 11 }, (_, i) => [72, 7.8 * i + 4]),
  ];
  return (
    <svg className="postcard-postage" width="72" height="86" viewBox="0 0 72 86">
      <rect width="72" height="86" fill="var(--color-sheet-frame)" />
      <rect x="6" y="6" width="60" height="74" fill="var(--color-sheet-seal)" />
      {holes.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="var(--color-sheet)" />)}
      <g color="var(--color-sheet)" transform="translate(36 37) scale(.43) translate(-49.5 -46)"><CatFace /></g>
      <text x="36" y="74" textAnchor="middle" fontSize="9" fill="var(--color-sheet)">KuraFlow</text>
    </svg>
  );
}

/** A postcard from Sydney with the stamp of the day. */
function Postcard({ course, today, streak }: PageProps) {
  const weekday = weekdayOf(today.date);
  const date = new Date(`${today.date}T00:00:00Z`)
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <div className="book-page book-page-sydney" aria-hidden="true">
      <span className="postcard-stamp"><Stamp kind={today.kind} art={stampsOf(course)[weekday]} size={152} rotate={-6} texture /></span>
      <PostageStamp />
      <svg className="postcard-waves" width="112" height="44" viewBox="0 0 112 44" fill="none" stroke="currentColor" strokeWidth="1.6">
        {[8, 17, 26, 35].map(y => <path key={y} d={`M0 ${y}q8 -6 16 0t16 0t16 0t16 0t16 0t16 0t16 0`} />)}
      </svg>
      {streak > 0 && <span className="postcard-streak">{streak === 1 ? '1 day' : `${streak} days in a row`}</span>}
      <span className="postcard-date">{date}</span>
      <span className="postcard-day">{WEEKDAYS[weekday]}</span>
    </div>
  );
}

export function TodayPage(props: PageProps) {
  const weekday = weekdayOf(props.today.date);
  const japanese = JAPANESE_WEEKDAYS[weekday];
  return (
    <section aria-label="Today’s page" className="book">
      {props.course.place === 'japan' ? <JapanesePage {...props} /> : <Postcard {...props} />}
      <p className="book-fact">
        {props.course.place === 'japan' ? (
          <>{WEEKDAYS[weekday]} is <span lang="ja">{japanese.kanji}曜日</span> ({japanese.reading}), the day of {japanese.meaning}.</>
        ) : (
          ENGLISH_WEEKDAY_FACTS[weekday]
        )}
      </p>
    </section>
  );
}
