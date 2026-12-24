import React, { useState } from 'react';
import { isRightAnswer, splitSentence } from '@/lib/exercises';
import type { FillInTheBlankBody } from '@/lib/types';
import type { ExerciseProps } from './LessonPlayer';

export function GapExercise({ body, title, isChecked, onAnswer }: ExerciseProps<FillInTheBlankBody>) {
  const pieces = splitSentence(body);
  const gaps = pieces.length - 1;
  const [given, setGiven] = useState<string[]>(() => Array(gaps).fill(''));
  const isRight = isRightAnswer(given, body);

  const write = (index: number, text: string) => {
    const next = given.map((before, i) => (i === index ? text : before));
    setGiven(next);
    onAnswer(next.every(part => part.trim()) ? isRightAnswer(next, body) : null);
  };

  return (
    <>
      <p className="exercise-task">{title}</p>
      <p className="exercise-question">
        {pieces.map((piece, index) => (
          <React.Fragment key={index}>
            {piece}
            {index < gaps && (
              <input
                type="text"
                className={`gap ${isChecked ? (isRight ? 'is-right' : 'is-mistake') : ''}`}
                aria-label={gaps > 1 ? `Gap ${index + 1} of ${gaps}` : 'The missing word'}
                style={{ width: `${Math.max(given[index].length, 5) + 3}ch` }}
                value={given[index]}
                readOnly={isChecked}
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={event => write(index, event.target.value)}
              />
            )}
          </React.Fragment>
        ))}
      </p>
    </>
  );
}
