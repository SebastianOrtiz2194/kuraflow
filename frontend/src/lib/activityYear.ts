import { addDays, weekdayOf, type ActivityDay } from './studyDays';

export interface MonthTotal {
  /** Like 2026-12. */
  month: string;
  days: number;
  xp: number;
}

/** One column for each week, from Monday to Sunday. Days outside the list are null. */
export function weeksOf(activity: ActivityDay[]): (ActivityDay | null)[][] {
  if (activity.length === 0) return [];
  const before = weekdayOf(activity[0].date);
  const cells = [...Array<null>(before).fill(null), ...activity];
  return Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => cells[week * 7 + day] ?? null));
}

/** The columns where a month starts. The first one is left out when the next name would touch it. */
export function monthStarts(weeks: (ActivityDay | null)[][]): { month: string; week: number }[] {
  const starts: { month: string; week: number }[] = [];
  weeks.forEach((days, week) => {
    const month = days.find(day => day !== null)?.date.slice(0, 7);
    if (month && month !== starts.at(-1)?.month) starts.push({ month, week });
  });
  return starts.length > 1 && starts[1].week - starts[0].week < 3 ? starts.slice(1) : starts;
}

/** The newest month first, back to the first one with a study day. */
export function monthTotals(activity: ActivityDay[]): MonthTotal[] {
  const months = new Map<string, MonthTotal>();
  const first = activity.findIndex(day => day.count > 0);
  for (const { date, count, xp } of first < 0 ? [] : activity.slice(first)) {
    const month = date.slice(0, 7);
    const total = months.get(month) ?? { month, days: 0, xp: 0 };
    months.set(month, { month, days: total.days + (count > 0 ? 1 : 0), xp: total.xp + xp });
  }
  return [...months.values()].reverse();
}

/** The last weeks, starting on a Monday. */
export function lastWeeks(activity: ActivityDay[], weeks: number): ActivityDay[] {
  const today = activity.at(-1)?.date;
  if (!today) return [];
  const first = addDays(today, -weekdayOf(today) - 7 * (weeks - 1));
  return activity.filter(day => day.date >= first);
}
