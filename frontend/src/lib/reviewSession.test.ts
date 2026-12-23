import { describe, expect, it } from 'vitest';
import { daysUntilNextReview, NEW_CARDS_PER_SESSION, pickSession } from './reviewSession';
import type { CardSchedule, FlashcardResponse } from './types';

const now = new Date('2026-03-10T09:00:00Z');

const card = (id: string) => ({ id }) as FlashcardResponse;
const schedule = (flashcardId: string, nextReview: string | null): CardSchedule => ({ flashcardId, nextReview, daysByQuality: {} });

describe('pickSession', () => {
  it('takes the due cards first, the longest wait at the front', () => {
    const cards = ['later', 'new', 'due', 'overdue'].map(card);
    const schedules = [
      schedule('later', '2026-03-12T09:00:00Z'),
      schedule('new', null),
      schedule('due', '2026-03-10T08:00:00Z'),
      schedule('overdue', '2026-03-01T08:00:00Z'),
    ];

    expect(pickSession(cards, schedules, now).map(c => c.id)).toEqual(['overdue', 'due', 'new']);
  });

  it('adds only a few new cards', () => {
    const ids = Array.from({ length: 30 }, (_, i) => `new-${i}`);

    const session = pickSession(ids.map(card), ids.map(id => schedule(id, null)), now);

    expect(session.map(c => c.id)).toEqual(ids.slice(0, NEW_CARDS_PER_SESSION));
  });

  it('is empty when every card waits for its date', () => {
    expect(pickSession([card('a')], [schedule('a', '2026-03-11T09:00:00Z')], now)).toEqual([]);
  });
});

describe('daysUntilNextReview', () => {
  it('counts to the first card that comes back', () => {
    const schedules = [schedule('a', '2026-03-16T09:00:00Z'), schedule('b', '2026-03-12T21:00:00Z')];

    expect(daysUntilNextReview(schedules, now)).toBe(3);
  });

  it('has no answer without reviewed cards', () => {
    expect(daysUntilNextReview([schedule('a', null)], now)).toBeNull();
  });
});
