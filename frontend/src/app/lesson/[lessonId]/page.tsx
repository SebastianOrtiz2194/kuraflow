'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { LessonPlayer } from '@/components/lesson/LessonPlayer';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { getLesson } from '@/lib/api';
import type { LessonDetailResponse } from '@/lib/types';
import '../../skeleton.css';

/** A lesson has the whole page: no menu, only a way out. */
export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [lesson, setLesson] = useState<LessonDetailResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [round, setRound] = useState(1);

  useEffect(() => {
    let isCurrent = true;
    getLesson(lessonId)
      .then(data => {
        if (isCurrent) setLesson({ ...data, contents: data.contents.sort((a, b) => a.sortOrder - b.sortOrder) });
      })
      .catch(() => {
        if (isCurrent) setFailed(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [lessonId, attempt]);

  const retry = () => {
    setFailed(false);
    setAttempt(count => count + 1);
  };

  return (
    <main id="content">
      {failed && (
        <Message mood="oops" title="This lesson didn’t load" text="Check your connection and try again.">
          <Button size="lg" onClick={retry}>Try again</Button>
          <Link href="/lessons" className="btn btn-ghost btn-lg">See all lessons</Link>
        </Message>
      )}
      {!failed && !lesson && (
        <div className="lesson-loading" role="status">
          <span className="sr-only">Loading the lesson</span>
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      )}
      {!failed && lesson && lesson.contents.length === 0 && (
        <Message mood="asleep" title={lesson.title} text="This lesson is empty for now. Come back soon.">
          <Link href="/lessons" className="btn btn-primary btn-lg">See all lessons</Link>
        </Message>
      )}
      {!failed && lesson && lesson.contents.length > 0 && (
        <LessonPlayer key={`${lesson.id}-${round}`} lesson={lesson} onRestart={() => setRound(round + 1)} />
      )}
    </main>
  );
}
