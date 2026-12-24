'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cat } from '@/components/brand/Cat';
import { useUser } from '@/context/UserContext';
import { getFlashcardsByIds } from '@/lib/api';
import type { FlashcardResponse } from '@/lib/types';

/** The cards that are due, with the first one on top. */
export function ReviewDeck({ compact = false }: { compact?: boolean }) {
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
    <section className={`review-deck ${compact ? 'is-compact' : ''}`}>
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
      <Link href="/flashcards" className="review-deck-action">{count === 0 ? 'Learn new cards' : 'Review cards'}</Link>
    </section>
  );
}
