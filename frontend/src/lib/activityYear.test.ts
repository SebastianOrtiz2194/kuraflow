import { describe, expect, it } from 'vitest';
import { lastWeeks, monthStarts, monthTotals, weeksOf } from './activityYear';
import { addDays, type ActivityDay } from './studyDays';

/** Every day from the first to the last one, with 10 XP on the days given. */
function days(first: string, last: string, studied: string[] = []): ActivityDay[] {
  const list: ActivityDay[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) {
    const active = studied.includes(date);
    list.push({ date, count: active ? 1 : 0, xp: active ? 10 : 0, level: active ? 1 : 0 });
  }
  return list;
}

describe('weeksOf', () => {
  it('puts Monday first and leaves the days outside empty', () => {
    // 23 December 2026 is a Wednesday.
    const weeks = weeksOf(days('2026-12-23', '2026-12-29'));
    expect(weeks.map(week => week.map(day => day?.date.slice(8) ?? '-').join(' '))).toEqual([
      '- - 23 24 25 26 27',
      '28 29 - - - - -',
    ]);
  });

  it('is empty without activity', () => {
    expect(weeksOf([])).toEqual([]);
  });
});

describe('monthStarts', () => {
  it('finds the first week of each month', () => {
    expect(monthStarts(weeksOf(days('2026-10-05', '2026-12-24')))).toEqual([
      { month: '2026-10', week: 0 },
      { month: '2026-11', week: 4 },
      { month: '2026-12', week: 9 },
    ]);
  });

  it('leaves out a first month that is almost over', () => {
    expect(monthStarts(weeksOf(days('2026-10-26', '2026-12-24')))[0].month).toBe('2026-11');
  });
});

describe('monthTotals', () => {
  it('adds the study days and the XP, newest first', () => {
    expect(monthTotals(days('2026-11-28', '2026-12-03', ['2026-11-30', '2026-12-01', '2026-12-02']))).toEqual([
      { month: '2026-12', days: 2, xp: 20 },
      { month: '2026-11', days: 1, xp: 10 },
    ]);
  });

  it('starts with the first study day', () => {
    expect(monthTotals(days('2026-01-01', '2026-12-24', ['2026-12-01'])).map(total => total.month)).toEqual(['2026-12']);
    expect(monthTotals(days('2026-01-01', '2026-12-24'))).toEqual([]);
  });
});

describe('lastWeeks', () => {
  it('starts on a Monday and ends today', () => {
    const last = lastWeeks(days('2026-11-01', '2026-12-24'), 2);
    expect([last[0].date, last.at(-1)!.date]).toEqual(['2026-12-14', '2026-12-24']);
  });
});
