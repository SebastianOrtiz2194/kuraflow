import React from 'react';
import Link from 'next/link';
import { Sign, type StopState } from '@/components/route/Sign';
import { shortTitleOf, signOf, type CourseProgress } from '@/lib/courseProgress';
import type { Course } from '@/lib/courses';
import type { LessonResponse } from '@/lib/types';
import { NextLesson } from './NextLesson';

function Row({ href, lessons, state, label, note }: {
  href: string;
  lessons: LessonResponse[];
  state: StopState;
  label: string;
  note: string;
}) {
  return (
    <li>
      <Link href={href} className={`phone-lesson ${state === 'ahead' ? 'is-ahead' : ''}`}>
        {lessons.map(lesson => <Sign key={lesson.id} text={signOf(lesson)} state={state} width={46} />)}
        <span className="phone-lesson-name">{label}</span>
        <span className="phone-lesson-note">{note}</span>
      </Link>
    </li>
  );
}

/** What is done, the next lesson and what comes after it, beside the line. */
export function PhoneLessons({ course, progress }: { course: Course; progress: CourseProgress }) {
  const { level, lessons, done, next } = progress;
  const levelPage = `/level/${level.id}`;
  const finished = lessons.filter(lesson => done.has(lesson.id));
  const [following, ...later] = lessons.filter(lesson => !done.has(lesson.id) && lesson.id !== next?.id);

  return (
    <section aria-label={course.levelTitle(level.code)}>
      <div className="phone-lessons-heading">
        <h2>{course.levelTitle(level.code)}</h2>
        <span>{finished.length} of {lessons.length} lessons done</span>
      </div>
      <ol className="phone-lessons">
        {finished.length > 0 && (
          <Row
            href={levelPage}
            lessons={finished.slice(-2)}
            state="done"
            label={finished.length === 1 ? shortTitleOf(finished[0]) : `${finished.length} lessons`}
            note="Done"
          />
        )}
        <li className="phone-lesson-now">
          <span aria-hidden="true" data-route="here" className="phone-lesson-mark" />
          <NextLesson course={course} progress={progress} compact />
        </li>
        {following && (
          <Row
            href={`/lesson/${following.id}`}
            lessons={[following]}
            state="ahead"
            label={shortTitleOf(following)}
            note={`${following.estimatedMinutes} min`}
          />
        )}
        {later.length > 0 && (
          <Row
            href={levelPage}
            lessons={later.slice(0, 2)}
            state="ahead"
            label={later.length === 1 ? shortTitleOf(later[0]) : `${later.length} more lessons`}
            note={`${later.reduce((minutes, lesson) => minutes + lesson.estimatedMinutes, 0)} min`}
          />
        )}
      </ol>
      <span aria-hidden="true" data-route="end" />
    </section>
  );
}
