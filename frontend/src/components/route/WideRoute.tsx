import React, { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import type { CourseProgress } from '@/lib/courseProgress';
import { shortTitleOf, signOf } from '@/lib/courseProgress';
import type { Course } from '@/lib/courses';
import { Sign, type StopState } from './Sign';
import './Route.css';

const STATE_WORDS: Record<StopState, string> = { done: 'done', current: 'next lesson', ahead: 'not started' };

function TrainLine({ ahead = false }: { ahead?: boolean }) {
  const pattern = useId();
  const tone = (name: string) => `var(--color-${name}${ahead ? '-ahead' : ''})`;
  return (
    <svg width="100%" height="22" style={{ opacity: ahead ? 'var(--opacity-track-ahead)' : 1 }}>
      <defs>
        <pattern id={pattern} width="13" height="22" patternUnits="userSpaceOnUse">
          <path d="M3 3.5H9.5L10.5 13H2z" fill={tone('sleeper')} />
          <path d="M2 13H10.5V16.5H2z" fill={tone('sleeper-shade')} />
        </pattern>
      </defs>
      <rect width="100%" height="22" fill={`url(#${pattern})`} />
      <rect y="4" width="100%" height="1.8" fill={tone('rail')} />
      <rect y="10" width="100%" height="3" fill={tone('rail')} />
      <rect y="10" width="100%" height="1" fill={tone('rail-shine')} />
    </svg>
  );
}

function FerryLine({ ahead = false }: { ahead?: boolean }) {
  const pattern = useId();
  const wave = 'M-12 11q6 -4 12 0t12 0t12 0t12 0t12 0t12 0';
  return (
    <svg width="100%" height="22">
      <defs>
        {ahead ? (
          <pattern id={pattern} width="20" height="22" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="11" r="3.6" fill="var(--color-buoy)" stroke="var(--color-buoy-line)" strokeWidth="1.8" />
          </pattern>
        ) : (
          <pattern id={pattern} width="48" height="22" patternUnits="userSpaceOnUse">
            <path d={wave} fill="none" stroke="var(--color-foam)" strokeWidth="8" opacity=".9" />
            <path d={wave} fill="none" stroke="var(--color-rail)" strokeWidth="3" />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="22" fill={`url(#${pattern})`} />
    </svg>
  );
}

/** The level as a journey: a train that passes Mount Fuji, or a ferry in Sydney Harbour. */
export function WideRoute({ course, progress }: { course: Course; progress: CourseProgress }) {
  const { level, modules, lessons, done, next } = progress;
  const titleId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLLIElement>(null);

  const doneCount = lessons.filter(lesson => done.has(lesson.id)).length;
  const position = next ? lessons.indexOf(next) : lessons.length - 1;
  const place = `${((position + 0.5) / lessons.length) * 100}%`;
  const Line = course.vehicle === 'train' ? TrainLine : FerryLine;

  // On a small window the line is wider than the page: start where the learner is.
  useEffect(() => {
    const box = scroller.current;
    const stop = current.current;
    if (box && stop) box.scrollLeft = stop.offsetLeft + stop.offsetWidth / 2 - box.clientWidth / 2;
  }, []);

  return (
    <section aria-labelledby={titleId} className={`wide-route in-${course.place}`}>
      <div className="wide-route-heading">
        <h2 id={titleId}>{course.levelTitle(level.code)}</h2>
        <span>{doneCount} of {lessons.length} lessons done</span>
      </div>

      <div
        ref={scroller}
        className="wide-route-scroller"
        role="region"
        aria-label={`Lessons in ${course.levelTitle(level.code)}`}
        tabIndex={0}
      >
        <div className="wide-route-canvas" style={{ minWidth: lessons.length * 82 + 32 }}>
          <div className="wide-route-scene" />
          <div aria-hidden="true" className="wide-route-line"><Line ahead /></div>

          <div className="wide-route-inner">
            <div className="wide-route-places">
              <div aria-hidden="true" className="wide-route-line wide-route-line-done" style={{ '--place': place } as React.CSSProperties}>
                <Line />
              </div>
              <div aria-hidden="true" className="wide-route-vehicle" style={{ left: place }} />

              <div className="wide-route-modules">
                {modules.map(item => (
                  <span
                    key={item.id}
                    className={next?.moduleId === item.id ? 'is-current' : undefined}
                    style={{ flex: `${item.lessons.length} 0 ${item.lessons.length * 82}px` }}
                  >
                    {item.title}
                  </span>
                ))}
              </div>

              <ol className="wide-route-stops">
                {lessons.map(lesson => {
                  const state: StopState = lesson.id === next?.id ? 'current' : done.has(lesson.id) ? 'done' : 'ahead';
                  return (
                    <li key={lesson.id} ref={state === 'current' ? current : undefined}>
                      <Link
                        href={`/lesson/${lesson.id}`}
                        title={lesson.title}
                        className={`stop stop-${state}`}
                        aria-current={state === 'current' ? 'step' : undefined}
                      >
                        <Sign text={signOf(lesson)} state={state} width={state === 'current' ? 78 : 68} standing />
                        <span>
                          {shortTitleOf(lesson)}
                          <span className="sr-only">, {STATE_WORDS[state]}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
