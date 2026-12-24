export interface ActivityDay {
  /** Like 2026-12-23. A day of the learner: the server knows their time zone, and the streak uses the same days. */
  date: string;
  count: number;
  xp: number;
  /** From 0 for a day off to 4 for a lot of XP. */
  level: number;
}

/** `saved` is a day off inside the current streak: a freeze kept the streak alive. */
export type DayKind = 'studied' | 'saved' | 'rest' | 'next';

export interface StudyDay {
  date: string;
  kind: DayKind;
}

const DAY = 24 * 60 * 60 * 1000;

function toDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

export function addDays(day: string, amount: number): string {
  return new Date(toDate(day).getTime() + amount * DAY).toISOString().slice(0, 10);
}

/** 0 is Monday and 6 is Sunday. */
export function weekdayOf(day: string): number {
  return (toDate(day).getUTCDay() + 6) % 7;
}

/** The day of a moment, where the learner is. */
export function localDay(moment: Date): string {
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return `${moment.getFullYear()}-${twoDigits(moment.getMonth() + 1)}-${twoDigits(moment.getDate())}`;
}

/** The last day of the list is today. */
export function todayOf(activity: ActivityDay[]): string {
  return activity.at(-1)?.date ?? localDay(new Date());
}

/**
 * The streak counts days with activity. Walking back from the last one until we have as many as the streak,
 * every empty day on the way was saved by a freeze.
 */
function savedDays(activity: ActivityDay[], currentStreak: number): Set<string> {
  const saved = new Set<string>();
  let gap: string[] = [];
  let studied = 0;
  for (let i = activity.length - 1; i >= 0 && studied < currentStreak; i--) {
    if (activity[i].count > 0) {
      if (studied > 0) gap.forEach(day => saved.add(day));
      gap = [];
      studied++;
    } else {
      gap.push(activity[i].date);
    }
  }
  return saved;
}

export function studyDays(days: string[], activity: ActivityDay[], currentStreak: number): StudyDay[] {
  const today = todayOf(activity);
  const studied = new Set(activity.filter(day => day.count > 0).map(day => day.date));
  const saved = savedDays(activity, currentStreak);
  return days.map(date => {
    if (studied.has(date)) return { date, kind: 'studied' };
    if (saved.has(date)) return { date, kind: 'saved' };
    // Today is still open.
    return { date, kind: date >= today ? 'next' : 'rest' };
  });
}

export function weekOf(day: string): string[] {
  const monday = addDays(day, -weekdayOf(day));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** All the days of a month, like 2026-12. */
export function monthDays(month: string): string[] {
  const days: string[] = [];
  for (let day = `${month}-01`; day.startsWith(month); day = addDays(day, 1)) days.push(day);
  return days;
}

export function addMonths(month: string, amount: number): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + amount, 1)).toISOString().slice(0, 7);
}
