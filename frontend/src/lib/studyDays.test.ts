import { describe, expect, it } from 'vitest';
import { addDays, addMonths, localDay, monthDays, studyDays, weekOf, weekdayOf, type ActivityDay } from './studyDays';

/** Days up to today, 23 December 2026: x is a day with activity. */
function activity(pattern: string): ActivityDay[] {
  return [...pattern].map((mark, i) => ({
    date: addDays('2026-12-23', i - pattern.length + 1),
    count: mark === 'x' ? 2 : 0,
    xp: mark === 'x' ? 20 : 0,
    level: mark === 'x' ? 2 : 0,
  }));
}

const kinds = (pattern: string, streak: number, days = weekOf('2026-12-23')) =>
  studyDays(days, activity(pattern), streak).map(day => day.kind);

it('takes the day from the clock of the learner', () => {
  expect(localDay(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
  expect(localDay(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
});

describe('studyDays', () => {
  it('shows studied days and days to come', () => {
    expect(kinds('xxx', 3)).toEqual(['studied', 'studied', 'studied', 'next', 'next', 'next', 'next']);
  });

  it('leaves today open until there is activity', () => {
    expect(kinds('xx.', 2)).toEqual(['studied', 'studied', 'next', 'next', 'next', 'next', 'next']);
  });

  it('shows a day off inside the streak as saved', () => {
    expect(kinds('x.x', 2).slice(0, 3)).toEqual(['studied', 'saved', 'studied']);
  });

  it('shows a day off before the streak as rest', () => {
    expect(kinds('x.x', 1).slice(0, 3)).toEqual(['studied', 'rest', 'studied']);
  });

  it('shows yesterday as rest when the streak is over, and says nothing about a freeze', () => {
    expect(kinds('x..', 0).slice(0, 3)).toEqual(['studied', 'rest', 'next']);
  });

  it('works without any activity', () => {
    expect(studyDays(['2020-01-01', '2999-01-01'], [], 0).map(day => day.kind)).toEqual(['rest', 'next']);
  });
});

describe('calendar', () => {
  it('starts the week on Monday', () => {
    expect(weekOf('2026-12-23')[0]).toBe('2026-12-21');
    expect(weekOf('2026-12-27')[6]).toBe('2026-12-27');
    expect(weekdayOf('2026-12-27')).toBe(6);
  });

  it('knows how long a month is', () => {
    expect(monthDays('2028-02')).toHaveLength(29);
    expect(monthDays('2026-12').at(-1)).toBe('2026-12-31');
  });

  it('moves between months across the year', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
});
