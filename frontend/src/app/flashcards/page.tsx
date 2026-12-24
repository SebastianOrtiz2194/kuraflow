'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LevelPicker } from '@/components/course/LevelPicker';
import { ReviewDeck } from '@/components/dashboard/ReviewDeck';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { loadCourseProgress, loadDecks } from '@/lib/courseProgress';
import type { Course } from '@/lib/courses';
import { useChosenCourse } from '@/lib/useChosenCourse';
import { useLoad } from '@/lib/useLoad';
import '../skeleton.css';
import './flashcards.css';

export default function FlashcardsPage() {
  const chosen = useChosenCourse();
  const [pickedCourse, setPickedCourse] = useState<Course | null>(null);
  const [pickedLevel, setPickedLevel] = useState<string | null>(null);

  const course = pickedCourse ?? chosen;
  const { data: progress, failed, retry } = useLoad(course?.code ?? null, () => loadCourseProgress(course!.code));
  const levelId = pickedLevel ?? progress?.level.id ?? null;
  const decks = useLoad(levelId, () => loadDecks(levelId!));

  const pickCourse = (next: Course) => {
    setPickedCourse(next);
    setPickedLevel(null);
  };

  return (
    <MainLayout>
      <div className="flashcards">
        <h1>Flashcards</h1>
        <ReviewDeck layout="wide" />

        {course && (
          <LevelPicker
            course={course}
            onCourse={pickCourse}
            levels={progress?.levels ?? []}
            levelId={levelId}
            onLevel={setPickedLevel}
          />
        )}

        {(failed || decks.failed) && (
          <Message small mood="oops" title="The decks didn’t load" text="Check your connection and try again.">
            <Button size="lg" onClick={failed ? retry : decks.retry}>Try again</Button>
          </Message>
        )}
        {!failed && !decks.failed && !decks.data && (
          <div role="status" className="skeleton flashcards-skeleton"><span className="sr-only">Loading the decks</span></div>
        )}
        {decks.data?.length === 0 && (
          <Message small mood="asleep" title="No decks yet" text="This level has no cards for now. Pick another one." />
        )}
        {decks.data?.map(({ id, title, decks: list }) => (
          <section key={id} aria-labelledby={id}>
            <h2 id={id}>{title}</h2>
            <ul className="deck-list">
              {list.map(deck => (
                <li key={deck.id}>
                  <Link href={`/flashcards/deck/${deck.id}`} className="deck">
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
      </div>
    </MainLayout>
  );
}
