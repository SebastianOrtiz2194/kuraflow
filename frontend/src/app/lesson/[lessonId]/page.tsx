'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FocusLoading } from '@/components/layout/FocusLoading';
import { LessonPlayer } from '@/components/lesson/LessonPlayer';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { getLesson } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';

/** A lesson has the whole page: no menu, only a way out. */
export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [round, setRound] = useState(1);
  const { data: lesson, failed, retry } = useLoad(lessonId, async () => {
    const { contents, ...rest } = await getLesson(lessonId);
    return { ...rest, contents: contents.sort((a, b) => a.sortOrder - b.sortOrder) };
  });

  return (
    <main id="content">
      {failed && (
        <Message mood="oops" title="This lesson didn’t load" text="Check your connection and try again.">
          <Button size="lg" onClick={retry}>Try again</Button>
          <Link href="/lessons" className="btn btn-ghost btn-lg">See all lessons</Link>
        </Message>
      )}
      {!failed && !lesson && <FocusLoading label="Loading the lesson" />}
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
