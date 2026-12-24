'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { FocusLayout } from '@/components/layout/FocusLayout';
import { FocusLoading } from '@/components/layout/FocusLoading';
import { Finish } from '@/components/stamps/Finish';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { useUser } from '@/context/UserContext';
import { getCardSchedules, getFlashcards, getFlashcardsByIds, getSrsDueCards, reviewSrsCard } from '@/lib/api';
import { nextReviewLabel } from '@/lib/reviewDates';
import { daysUntilNextReview, DUE_CARDS_PER_SESSION, pickSession } from '@/lib/reviewSession';
import { sounds } from '@/lib/soundEffects';
import type { CardSchedule, FlashcardResponse } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import { useShortcuts } from '@/lib/useShortcuts';
import { StudyCard } from './StudyCard';
import './StudySession.css';

/** How well you knew the card. The quality goes from 0 to 5; from 3 on, the card comes back later. */
const RATINGS = [
  { label: 'Again', quality: 1 },
  { label: 'Hard', quality: 3 },
  { label: 'Good', quality: 4 },
  { label: 'Easy', quality: 5 },
] as const;

interface Review {
  cardId: string;
  quality: number;
}

const cardCount = (count: number) => `${count} ${count === 1 ? 'card' : 'cards'}`;

async function loadCards(deckId: string | null) {
  const source = deckId
    ? await getFlashcards(deckId)
    : await getSrsDueCards().then(due =>
        due.length > 0 ? getFlashcardsByIds(due.slice(0, DUE_CARDS_PER_SESSION).map(card => card.flashcardId)) : []
      );
  const schedules = source.length > 0 ? await getCardSchedules(source.map(card => card.id)) : [];
  return { source, schedules, picked: pickSession(source, schedules, new Date()) };
}

function StudyRound({ cards, schedules, onNextRound }: {
  cards: FlashcardResponse[];
  schedules: CardSchedule[];
  onNextRound: () => void;
}) {
  const { refreshUser } = useUser();
  const [index, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [known, setKnown] = useState(0);
  const [unsaved, setUnsaved] = useState<Review[]>([]);
  const [busy, setBusy] = useState<'save' | 'more' | null>(null);
  const pending = useRef<Promise<Review | null>[]>([]);

  const card = cards[index];
  const isDone = index === cards.length;
  const daysByQuality = schedules.find(schedule => schedule.flashcardId === card?.id)?.daysByQuality;

  /** Returns the review when it was not saved. */
  const save = (review: Review): Promise<Review | null> =>
    reviewSrsCard(review.cardId, review.quality).then(
      () => null,
      () => {
        setUnsaved(before => [...before, review]);
        return review;
      },
    );

  const open = () => {
    sounds.playFlip();
    setIsOpen(true);
  };

  const rate = (quality: number) => {
    // You don't have to wait for the server between two cards.
    pending.current.push(save({ cardId: card.id, quality }));
    if (quality >= 3) setKnown(count => count + 1);
    setIsOpen(false);
    setIndex(index + 1);
    if (index + 1 < cards.length) return;
    sounds.playCelebration();
    Promise.all(pending.current).then(refreshUser);
  };

  /** The next round asks the server which cards are due, so the server must have every review first. */
  const finishSaving = async (then: 'save' | 'more') => {
    setBusy(then);
    const failed = (await Promise.all(pending.current)).filter(review => review !== null);
    if (failed.length > 0) {
      setUnsaved([]);
      pending.current = failed.map(save);
      const isSaved = (await Promise.all(pending.current)).every(review => review === null);
      refreshUser();
      if (!isSaved) return setBusy(null);
    }
    if (then === 'more') onNextRound();
    else setBusy(null);
  };

  useShortcuts(event => {
    if (isDone) return;
    const isOnControl = event.target instanceof HTMLElement && event.target.closest('a, button');
    if (!isOpen && !isOnControl && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      open();
    }
    const rating = RATINGS[Number(event.key) - 1];
    if (isOpen && rating) rate(rating.quality);
  });

  if (isDone) {
    const again = cards.length - known;
    return (
      <Finish
        title="Review done"
        note={unsaved.length > 0 ? `${cardCount(unsaved.length)} not saved. Check your connection.` : undefined}
        actions={
          <>
            {(unsaved.length > 0 || busy === 'save') && (
              <Button size="lg" isLoading={busy === 'save'} disabled={busy !== null} onClick={() => finishSaving('save')}>Save again</Button>
            )}
            <Button
              size="lg"
              variant={unsaved.length > 0 ? 'outline' : 'primary'}
              isLoading={busy === 'more'}
              disabled={busy !== null}
              onClick={() => finishSaving('more')}
            >
              More cards
            </Button>
            <Link href="/flashcards" className="btn btn-outline btn-lg">All decks</Link>
            <Link href="/dashboard" className="btn btn-ghost btn-lg">Back to the dashboard</Link>
          </>
        }
      >
        <p>
          You reviewed {cardCount(cards.length)}.{' '}
          {again === 0 ? 'You knew all of them.' : `You knew ${known}, and ${again} will come back tomorrow.`}
        </p>
      </Finish>
    );
  }

  return (
    <FocusLayout
      title="Flashcards"
      position={`Card ${index + 1} of ${cards.length}`}
      total={cards.length}
      done={index + (isOpen ? 0.5 : 0)}
      leaveLabel="Leave the review"
      leaveTo="/flashcards"
      actions={
        isOpen ? (
          <div role="group" aria-label="How well did you know it?" className="ratings">
            {RATINGS.map(({ label, quality }, position) => (
              <button key={label} type="button" className={`rating rating-${label.toLowerCase()}`} onClick={() => rate(quality)}>
                <span className="rating-label">
                  <span aria-hidden="true" className="rating-key">{position + 1}</span>
                  {label}
                </span>
                {daysByQuality && <span className="rating-date">{nextReviewLabel(daysByQuality[quality])}</span>}
              </button>
            ))}
          </div>
        ) : (
          <Button size="lg" className="study-open" onClick={open}>Show the answer</Button>
        )
      }
    >
      <StudyCard key={card.id} card={card} isOpen={isOpen} />
    </FocusLayout>
  );
}

/** Without a deck, it shows the cards that are due today in any deck. */
export function StudySession({ deckId = null }: { deckId?: string | null }) {
  const [round, setRound] = useState(1);
  const [practise, setPractise] = useState(false);
  const { data, failed, retry } = useLoad(`${deckId ?? 'due'} ${round}`, () => loadCards(deckId), { once: true });

  if (failed) {
    return (
      <Message mood="oops" title="The cards didn’t load" text="Check your connection and try again.">
        <Button size="lg" onClick={retry}>Try again</Button>
        <Link href="/flashcards" className="btn btn-ghost btn-lg">All decks</Link>
      </Message>
    );
  }
  if (!data) return <FocusLoading label="Loading the cards" />;

  const cards = data.picked.length > 0 || !practise ? data.picked : data.source;
  if (cards.length === 0) {
    const days = daysUntilNextReview(data.schedules, new Date());
    return (
      <Message
        mood="asleep"
        title="Nothing to review now"
        text={days === null ? 'Pick a deck to learn new cards.' : `The next card comes back ${nextReviewLabel(days).toLowerCase()}.`}
      >
        <Link href="/flashcards" className="btn btn-primary btn-lg">All decks</Link>
        {data.source.length > 0 && <Button variant="ghost" size="lg" onClick={() => setPractise(true)}>Practise anyway</Button>}
      </Message>
    );
  }

  const nextRound = () => {
    setPractise(false);
    setRound(round + 1);
  };
  return <StudyRound key={round} cards={cards} schedules={data.schedules} onNextRound={nextRound} />;
}
