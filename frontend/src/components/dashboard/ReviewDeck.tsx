'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cat } from '@/components/brand/Cat';
import { useUser } from '@/context/UserContext';
import { getFlashcardsByIds } from '@/lib/api';
import type { FlashcardResponse } from '@/lib/types';
import './ReviewDeck.css';

interface ReviewDeckProps {
  /** Tall for a column, wide for a whole row, and compact without the picture. */
  layout?: 'tall' | 'wide' | 'compact';
}

/** The cards that are due, with the first one on top. */
export function ReviewDeck({ layout = 'tall' }: ReviewDeckProps) {
  const compact = layout === 'compact';
  const { dueCards } = useUser();
  const [topCard, setTopCard] = useState<FlashcardResponse | null>(null);
  const count = dueCards?.length ?? 0;
  const firstId = dueCards?.[0]?.flashcardId;

  useEffect(() => {
    if (compact || !firstId) return;
    let isCurrent = true;
    getFlashcardsByIds([firstId])
      .then(([card]) => {
        if (isCurrent) setTopCard(card ?? null);
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [compact, firstId]);

  const title = count === 0 ? 'No cards to review' : `${count} ${count === 1 ? 'card' : 'cards'} to review`;
  return (
    <section className={`review-deck is-${layout}`}>
      {!compact && (
        <div aria-hidden="true" className="review-deck-stack">
          <div />
          <div />
          <div>
            {count > 0 && topCard ? (
              <>
                <span className="review-deck-word" data-long={topCard.front.text.length > 5 || undefined}>{topCard.front.text}</span>
                {topCard.front.reading && topCard.front.reading !== topCard.front.text && <span className="review-deck-note">{topCard.front.reading}</span>}
              </>
            ) : (
              <Cat mood={count > 0 ? 'wink' : 'happy'} size={92} />
            )}
          </div>
        </div>
      )}
      <h2>{title}</h2>
      {count > 0 && <Link href="/flashcards/review" className="review-deck-action">Review cards</Link>}
      {count === 0 && layout !== 'wide' && <Link href="/flashcards" className="review-deck-action">Learn new cards</Link>}
      {count === 0 && layout === 'wide' && <p>Pick a deck to learn new ones.</p>}
    </section>
  );
}
