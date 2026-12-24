import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { InkTexture, Stamp } from '@/components/stamps/Stamp';
import { stampsOf } from '@/components/stamps/WeekStamps';
import { Button } from '@/components/ui/Button';
import { getLessons } from '@/lib/api';
import { chosenCourse } from '@/lib/courses';
import { todayOf, weekdayOf } from '@/lib/studyDays';
import type { LessonDetailResponse, LessonResponse } from '@/lib/types';

export type SaveState = { status: 'saving' | 'failed' } | { status: 'saved'; xp: number };

interface LessonCompleteProps {
  lesson: LessonDetailResponse;
  right: number;
  exercises: number;
  saveState: SaveState;
  onSaveAgain: () => void;
  onRestart: () => void;
}

function resultWords(right: number, exercises: number): string {
  if (exercises === 0) return 'You read all of it.';
  if (right === exercises) return `All ${exercises} answers were right.`;
  return `${right} of ${exercises} answers were right. Practise again to get them all.`;
}

/** The lesson after this one in the same module, or null at its end. */
function useNextLesson({ id, moduleId }: LessonDetailResponse): LessonResponse | null {
  const [next, setNext] = useState<LessonResponse | null>(null);
  useEffect(() => {
    let isCurrent = true;
    getLessons(moduleId)
      .then(lessons => {
        const inOrder = lessons.sort((a, b) => a.sortOrder - b.sortOrder);
        const position = inOrder.findIndex(item => item.id === id);
        if (isCurrent) setNext(position < 0 ? null : inOrder[position + 1] ?? null);
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [id, moduleId]);
  return next;
}

/** The end of a lesson puts the stamp of the day on the page. */
export function LessonComplete({ lesson, right, exercises, saveState, onSaveAgain, onRestart }: LessonCompleteProps) {
  const next = useNextLesson(lesson);
  const art = stampsOf(chosenCourse())[weekdayOf(todayOf([]))];

  return (
    <div className="lesson-complete">
      <InkTexture />
      <div className="lesson-complete-stamp"><Stamp kind="studied" art={art} size={188} rotate={-8} texture /></div>
      <h1>Lesson done</h1>
      <p className="lesson-complete-name">{lesson.title}</p>
      <p>{resultWords(right, exercises)}</p>

      <div role="status" className="lesson-complete-xp">
        {saveState.status === 'saving' && 'Saving your progress'}
        {saveState.status === 'saved' && (saveState.xp > 0 ? `You earned ${saveState.xp} XP` : 'You already have the XP for this lesson')}
        {saveState.status === 'failed' && 'Your progress isn’t saved. Check your connection.'}
      </div>

      <div className="lesson-complete-actions">
        {saveState.status === 'failed' ? (
          <Button size="lg" onClick={onSaveAgain}>Save again</Button>
        ) : (
          next && (
            <Link href={`/lesson/${next.id}`} replace className="btn btn-primary btn-lg">
              <span>Next: {next.title}</span>
            </Link>
          )
        )}
        <Link href="/dashboard" className={`btn btn-lg ${next || saveState.status === 'failed' ? 'btn-outline' : 'btn-primary'}`}>
          Back to the dashboard
        </Link>
        <Button variant="ghost" size="lg" onClick={onRestart}>Practise again</Button>
      </div>
    </div>
  );
}
