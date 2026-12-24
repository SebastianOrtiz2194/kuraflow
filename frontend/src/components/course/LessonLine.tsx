import React from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Sign, type StopState } from '@/components/route/Sign';
import { signOf } from '@/lib/courseProgress';
import type { Course } from '@/lib/courses';
import type { LessonResponse } from '@/lib/types';
import './LessonLine.css';

interface LessonLineProps {
  course: Course;
  lessons: LessonResponse[];
  /** The best score of each lesson that is done. */
  scores: Map<string, number | null>;
  nextId: string | null;
  labelledBy: string;
}

/** The lessons of a module as stops of the same line as on the dashboard. */
export function LessonLine({ course, lessons, scores, nextId, labelledBy }: LessonLineProps) {
  return (
    <ol className={`lesson-line by-${course.vehicle}`} aria-labelledby={labelledBy}>
      {lessons.map(lesson => {
        const isDone = scores.has(lesson.id);
        const state: StopState = isDone ? 'done' : lesson.id === nextId ? 'current' : 'ahead';
        const score = scores.get(lesson.id);
        return (
          <li key={lesson.id} className={`line-stop is-${state}`}>
            <Link href={`/lesson/${lesson.id}`} prefetch={false} aria-current={state === 'current' ? 'step' : undefined}>
              <Sign text={signOf(lesson)} state={state} width={58} />
              <span className="line-text">
                <strong>{lesson.title}</strong>
                <span>{lesson.description}</span>
              </span>
              <span className="line-facts">
                {isDone ? (
                  <span className="line-done">
                    <Check size={18} aria-hidden="true" />
                    {typeof score === 'number' ? `Done, ${Math.round(score)}%` : 'Done'}
                  </span>
                ) : (
                  `${lesson.estimatedMinutes} min, ${lesson.xpReward} XP`
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
