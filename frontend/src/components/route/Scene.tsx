import React from 'react';
import type { Course } from '@/lib/courses';
import { RouteLine } from './RouteLine';
import { Sign } from './Sign';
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
    <div role="img" aria-label={`${WORDS[course.place]}. ${stops.length ? 'Each stop is a lesson.' : ''}`.trim()} className={`scene in-${course.place}`}>
      <div className="scene-picture" />
      <div className="scene-line"><RouteLine course={course} ahead /></div>
      <div className="scene-places">
        <div className="scene-line scene-line-done"><RouteLine course={course} /></div>
        <div className="scene-vehicle" />
        <div className="scene-stops">
          {stops.map(([sign, name], i) => (
            <div key={sign} className={i === 2 ? 'is-current' : undefined}>
              <Sign text={sign} state={i < 2 ? 'done' : i === 2 ? 'current' : 'ahead'} width={i === 2 ? 78 : 68} standing />
              {name}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
