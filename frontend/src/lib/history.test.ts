import { describe, expect, it } from 'vitest';
import { dayName, groupHistory } from './history';

const item = (description: string, xpEarned: number, timestamp: string) => ({ type: 'ANY', description, xpEarned, timestamp });

describe('groupHistory', () => {
  it('puts the same things of a day in one line and adds their XP', () => {
    const history = groupHistory([
      item('Reviewed a flashcard', 5, '2026-12-23T12:03:00'),
      item('Completed lesson', 20, '2026-12-23T12:02:00'),
      item('Reviewed a flashcard', 5, '2026-12-23T12:01:00'),
      item('Reviewed a flashcard', 5, '2026-12-22T12:00:00'),
    ]);
    expect(history.map(day => day.entries)).toEqual([
      [{ text: 'Reviewed 2 flashcards', xp: 10 }, { text: 'Finished a lesson', xp: 20 }],
      [{ text: 'Reviewed a flashcard', xp: 5 }],
    ]);
  });

  it('keeps the words of the server when they are new', () => {
    const [day] = groupHistory([item('Won a race', 1, '2026-12-23T12:00:00'), item('Won a race', 1, '2026-12-23T11:00:00')]);
    expect(day.entries).toEqual([{ text: 'Won a race (2)', xp: 2 }]);
  });
});

describe('dayName', () => {
  const now = new Date('2026-12-23T00:30:00');

  it('counts days of the calendar, not hours', () => {
    expect(dayName(new Date('2026-12-23T00:10:00'), now)).toBe('Today');
    expect(dayName(new Date('2026-12-22T23:50:00'), now)).toBe('Yesterday');
    expect(dayName(new Date('2026-12-20T09:00:00'), now)).toBe('Sunday 20 December');
  });
});
