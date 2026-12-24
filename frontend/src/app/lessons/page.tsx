'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { LessonLine } from '@/components/course/LessonLine';
import { LevelPicker } from '@/components/course/LevelPicker';
import { MainLayout } from '@/components/layout/MainLayout';
import { SearchButton } from '@/components/layout/Search';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { loadLessons } from '@/lib/courseProgress';
import { useLevelPicker } from '@/lib/useLevelPicker';
import { useLoad } from '@/lib/useLoad';
import '../skeleton.css';
import './lessons.css';

const loading = (
  <div role="status" className="skeleton lessons-skeleton"><span className="sr-only">Loading the lessons</span></div>
);

function LevelLessons() {
  const { course, progress, levelId, failed, retry, show } = useLevelPicker();
  // The level that you are in came with the progress. Others load when you open them.
  const isLoaded = levelId === progress?.level.id;
  const other = useLoad(isLoaded ? null : levelId, () => loadLessons(levelId!));
  const modules = isLoaded ? progress?.modules : other.data;
  const level = progress?.levels.find(item => item.id === levelId);

  if (failed || other.failed) {
    return (
      <Message small mood="oops" title="The lessons didn’t load" text="Check your connection and try again.">
        <Button size="lg" onClick={failed ? retry : other.retry}>Try again</Button>
      </Message>
    );
  }
  if (!course) return loading;

  const lessons = modules?.flatMap(item => item.lessons) ?? [];
  const scores = new Map(progress?.progress.filter(item => item.status === 'COMPLETED').map(item => [item.lessonId, item.score]));
  const next = lessons.find(lesson => !scores.has(lesson.id)) ?? null;
  const doneCount = lessons.filter(lesson => scores.has(lesson.id)).length;

  return (
    <>
      <LevelPicker
        course={course}
        onCourse={picked => show(picked)}
        levels={progress?.levels ?? []}
        levelId={levelId}
        onLevel={id => show(course, id)}
      />
      {!modules || !progress ? loading : (
        <>
          {lessons.length === 0 && (
            <Message small mood="asleep" title="No lessons yet" text="This level is empty for now. Pick another one." />
          )}
          {lessons.length > 0 && level && (
            <section aria-label="Your progress" className="level-summary">
              <div className="level-summary-text">
                <h2>{course.levelTitle(level.code)}</h2>
                <p>{doneCount} of {lessons.length} lessons done</p>
                <ProgressBar value={(doneCount / lessons.length) * 100} />
              </div>
              <div className="level-summary-actions">
                {progress.finished.length > 0 && (
                  <Link href={`/practice?course=${course.code}`} className={`btn btn-lg ${next ? 'btn-outline' : 'btn-primary'}`}>Practise</Link>
                )}
                {next && (
                  <Link href={`/lesson/${next.id}`} className="btn btn-primary btn-lg">
                    {doneCount === 0 ? 'Start with' : 'Continue with'} {next.shortTitle || next.title}
                  </Link>
                )}
              </div>
            </section>
          )}
          {modules.filter(item => item.lessons.length > 0).map(item => (
            <section key={item.id}>
              <h2 id={item.id}>{item.title}</h2>
              <p className="lessons-module-text">{item.description}</p>
              <LessonLine course={course} lessons={item.lessons} scores={scores} nextId={next?.id ?? null} labelledBy={item.id} />
            </section>
          ))}
        </>
      )}
    </>
  );
}

export default function LessonsPage() {
  return (
    <MainLayout>
      <div className="lessons">
        <div className="page-title-row">
          <h1>Lessons</h1>
          <SearchButton className="round-button"><span className="sr-only">Search</span></SearchButton>
        </div>
        <Suspense fallback={loading}>
          <LevelLessons />
        </Suspense>
      </div>
    </MainLayout>
  );
}
