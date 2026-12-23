import type { CardSchedule, FlashcardResponse } from './types';

export const NEW_CARDS_PER_SESSION = 5;
export const DUE_CARDS_PER_SESSION = 50;

export function pickSession(cards: FlashcardResponse[], schedules: CardSchedule[], now: Date): FlashcardResponse[] {
  const nextReview = new Map(schedules.map(schedule => [schedule.flashcardId, schedule.nextReview]));
  const dueSince = (card: FlashcardResponse) => Date.parse(nextReview.get(card.id) ?? '');

  const due = cards.filter(card => dueSince(card) <= now.getTime()).sort((a, b) => dueSince(a) - dueSince(b));
  const unseen = cards.filter(card => !nextReview.get(card.id));

  return [...due.slice(0, DUE_CARDS_PER_SESSION), ...unseen.slice(0, NEW_CARDS_PER_SESSION)];
}

export function daysUntilNextReview(schedules: CardSchedule[], now: Date): number | null {
  const dates = schedules.flatMap(schedule => (schedule.nextReview ? [Date.parse(schedule.nextReview)] : []));
  if (dates.length === 0) return null;
  return Math.max(1, Math.ceil((Math.min(...dates) - now.getTime()) / 86_400_000));
}
