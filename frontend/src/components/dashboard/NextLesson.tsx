import React from 'react';
import Link from 'next/link';
import { Cat } from '@/components/brand/Cat';
import { WritingTile } from '@/components/route/WritingTile';
import { signOf, type CourseProgress } from '@/lib/courseProgress';
import type { Course } from '@/lib/courses';

/** The one thing to do next. */
export function NextLesson({ course, progress, compact = false }: {
  course: Course;
  progress: CourseProgress;
  compact?: boolean;
}) {
  const { next, level } = progress;
  const className = `next-lesson ${compact ? 'is-compact' : ''}`;

  if (!next) {
    return (
      <section className={className}>
        <div className="next-lesson-text">
          <h2>{course.levelTitle(level.code)} is done</h2>
          <p>You finished every lesson that we have for now. Practise what you know, or review your cards.</p>
          <Link href={`/practice?course=${course.code}`} className="btn btn-primary btn-lg next-lesson-action">Practise</Link>
        </div>
        <Cat mood="happy" size={compact ? 104 : 190} className="next-lesson-cat" />
      </section>
    );
  }

  const start = (
    <Link href={`/lesson/${next.id}`} className="btn btn-primary btn-lg next-lesson-action">Start lesson</Link>
  );
  return (
    <section className={className}>
      <div className="next-lesson-text">
        <h2>{next.title}</h2>
        <p>{next.description}</p>
        <p className="next-lesson-facts">{next.estimatedMinutes} min, {next.xpReward} XP</p>
        {!compact && start}
      </div>
      <WritingTile text={signOf(next)} course={course.code} practice={!compact} className="next-lesson-tile" />
      {compact && start}
    </section>
  );
}
