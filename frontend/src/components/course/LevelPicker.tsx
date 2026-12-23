import React from 'react';
import { COURSES, type Course } from '@/lib/courses';
import type { LevelResponse } from '@/lib/types';
import './LevelPicker.css';

interface LevelPickerProps {
  course: Course;
  onCourse: (course: Course) => void;
  levels: LevelResponse[];
  levelId: string | null;
  onLevel: (levelId: string) => void;
}

/** Two rows of buttons: the course, and its levels. */
export function LevelPicker({ course, onCourse, levels, levelId, onLevel }: LevelPickerProps) {
  return (
    <div className="level-picker">
      <div role="group" aria-label="Course" className="picker-courses">
        {Object.values(COURSES).map(item => (
          <button key={item.code} type="button" aria-pressed={item === course} onClick={() => onCourse(item)}>
            <span aria-hidden="true" className="picker-character">{item.character}</span>
            {item.name}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Level" className="picker-levels">
        {levels.map(level => (
          <button key={level.id} type="button" aria-pressed={level.id === levelId} onClick={() => onLevel(level.id)}>
            {level.code}
          </button>
        ))}
      </div>
    </div>
  );
}
