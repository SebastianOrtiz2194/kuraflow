'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { LevelPicker } from '@/components/course/LevelPicker';
import { ReviewDeck } from '@/components/dashboard/ReviewDeck';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { loadDecks } from '@/lib/courseProgress';
import { useLevelPicker } from '@/lib/useLevelPicker';
import { useLoad } from '@/lib/useLoad';
import '../skeleton.css';
import './flashcards.css';

const loading = (
  <div role="status" className="skeleton flashcards-skeleton"><span className="sr-only">Loading the decks</span></div>
);

function LevelDecks() {
  const { course, progress, levelId, failed, retry, show } = useLevelPicker();
  const decks = useLoad(levelId, () => loadDecks(levelId!));

  if (failed || decks.failed) {
    return (
      <Message small mood="oops" title="The decks didn’t load" text="Check your connection and try again.">
        <Button size="lg" onClick={failed ? retry : decks.retry}>Try again</Button>
      </Message>
    );
  }
  if (!course) return loading;

  return (
    <>
      <LevelPicker
        course={course}
        onCourse={picked => show(picked)}
        levels={progress?.levels ?? []}
        levelId={levelId}
        onLevel={id => show(course, id)}
      />
      {!decks.data && loading}
      {decks.data?.length === 0 && (
        <Message small mood="asleep" title="No decks yet" text="This level has no cards for now. Pick another one." />
      )}
      {decks.data?.map(({ id, title, decks: list }) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id}>{title}</h2>
          <ul className="deck-list">
            {list.map(deck => (
              <li key={deck.id}>
                <Link href={`/flashcards/deck/${deck.id}`} prefetch={false} className="deck">
                  <span className="deck-count"><strong>{deck.cardCount}</strong> cards</span>
                  <span className="deck-text">
                    <strong>{deck.title}</strong>
                    <span>{deck.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

export default function FlashcardsPage() {
  return (
    <MainLayout>
      <div className="flashcards">
        <h1>Flashcards</h1>
        <ReviewDeck layout="wide" />
        <Suspense fallback={loading}>
          <LevelDecks />
        </Suspense>
      </div>
    </MainLayout>
  );
}
