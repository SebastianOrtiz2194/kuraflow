import type { ActivityItem } from './types';

export interface HistoryEntry {
  text: string;
  xp: number;
}

export interface HistoryDay {
  /** The first moment of that day that we know, to write its date. */
  date: Date;
  entries: HistoryEntry[];
}

/** The server writes one line for each lesson and each card. */
const TEXTS: Record<string, [one: string, many: (count: number) => string]> = {
  'Completed lesson': ['Finished a lesson', count => `Finished ${count} lessons`],
  'Practiced a lesson again': ['Practised a lesson again', count => `Practised ${count} lessons again`],
  'Did a practice quiz': ['Did a practice quiz', count => `Did ${count} practice quizzes`],
  'Reviewed a flashcard': ['Reviewed a flashcard', count => `Reviewed ${count} flashcards`],
  'Practised a flashcard early': ['Practised a flashcard early', count => `Practised ${count} flashcards early`],
};

/** Puts the same things of one day together: twelve cards are one line. */
export function groupHistory(items: ActivityItem[]): HistoryDay[] {
  const days = new Map<string, { date: Date; groups: Map<string, { count: number; xp: number }> }>();
  for (const { description, xpEarned, timestamp } of items) {
    const date = new Date(timestamp);
    const day = days.get(date.toDateString()) ?? { date, groups: new Map() };
    const group = day.groups.get(description) ?? { count: 0, xp: 0 };
    day.groups.set(description, { count: group.count + 1, xp: group.xp + xpEarned });
    days.set(date.toDateString(), day);
  }

  return [...days.values()].map(({ date, groups }) => ({
    date,
    entries: [...groups].map(([description, { count, xp }]) => {
      const [one, many] = TEXTS[description] ?? [description, () => `${description} (${count})`];
      return { text: count === 1 ? one : many(count), xp };
    }),
  }));
}

export function dayName(date: Date, now: Date): string {
  const midnight = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const daysAgo = Math.round((midnight(now) - midnight(date)) / 86_400_000);
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  return date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
}
