'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FocusLoading } from '@/components/layout/FocusLoading';
import { PracticeQuiz } from '@/components/practice/PracticeQuiz';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { getPractice } from '@/lib/api';
import { loadCourseProgress } from '@/lib/courseProgress';
import { chosenCourse, COURSES } from '@/lib/courses';
import { useLoad } from '@/lib/useLoad';

const EXERCISES = 10;
const loading = <FocusLoading label="Loading the practice" />;

/** Exercises from the lessons that you finished in this course. */
function Practice() {
  const code = useSearchParams().get('course');
  const [round, setRound] = useState(1);
  const { data: exercises, failed, retry } = useLoad(`practice-${code}-${round}`, async () => {
    const course = code === 'ja' || code === 'en' ? COURSES[code] : chosenCourse();
    const finished = (await loadCourseProgress(course.code))?.finished ?? [];
    return finished.length > 0 ? getPractice(finished.map(lesson => lesson.id), EXERCISES) : [];
  }, { once: true });

  if (failed) {
    return (
      <Message mood="oops" title="The practice didn’t load" text="Check your connection and try again.">
        <Button size="lg" onClick={retry}>Try again</Button>
        <Link href="/lessons" className="btn btn-ghost btn-lg">See all lessons</Link>
      </Message>
    );
  }
  if (!exercises) return loading;
  if (exercises.length === 0) {
    return (
      <Message mood="thinking" title="Nothing to practise yet" text="Finish your first lesson. Then its exercises come back here, mixed with its words.">
        <Link href="/lessons" className="btn btn-primary btn-lg">See all lessons</Link>
      </Message>
    );
  }
  return <PracticeQuiz key={round} exercises={exercises} onRestart={() => setRound(round + 1)} />;
}

export default function PracticePage() {
  return <main id="content"><Suspense fallback={loading}><Practice /></Suspense></main>;
}
