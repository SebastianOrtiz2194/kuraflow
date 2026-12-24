import React from 'react';
import type { Course } from '@/lib/courses';
import { RouteLine } from './RouteLine';
import { Sign, type StopState } from './Sign';
import './Route.css';
import './Scene.css';

const WORDS: Record<Course['place'], string> = {
  japan: 'A train passes Mount Fuji',
  sydney: 'A ferry crosses Sydney Harbour',
};

interface SceneProps {
  course: Course;
  /** The first signs of the line: the train is at the third one. */
  stops?: [sign: string, name: string][];
}

/** The picture of a course from edge to edge, for pages without a level. */
export function Scene({ course, stops = [] }: SceneProps) {
  return (
    <div
      role="img"
      aria-label={`${WORDS[course.place]}. ${stops.length ? 'Each stop is a lesson.' : ''}`.trim()}
      className={`route-frame in-${course.place}`}
    >
      <div className="route-view">
        <div className="route-picture" />
        <div className="route-line"><RouteLine course={course} ahead /></div>
        <div className="scene-places">
          <div className="route-line route-line-done"><RouteLine course={course} /></div>
          <div className="route-vehicle" />
          <div className="route-stops">
            {stops.map(([sign, name], i) => {
              const state: StopState = i < 2 ? 'done' : i === 2 ? 'current' : 'ahead';
              return (
                <div key={sign} className={`stop stop-${state}`}>
                  <Sign text={sign} state={state} />
                  {name}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
