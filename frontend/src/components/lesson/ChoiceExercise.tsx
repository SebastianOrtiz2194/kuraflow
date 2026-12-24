import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { MCQBody } from '@/lib/types';
import { useShortcuts } from '@/lib/useShortcuts';
import type { ExerciseProps } from './LessonPlayer';

/** Keys: 1 to 4, or A to D. */
export function ChoiceExercise({ body, title, isChecked, onAnswer }: ExerciseProps<MCQBody>) {
  const [chosen, setChosen] = useState<number | null>(null);

  const choose = (index: number) => {
    if (isChecked) return;
    setChosen(index);
    onAnswer(index === body.correct);
  };

  useShortcuts(event => {
    const key = event.key.toLowerCase();
    const index = '1234'.includes(key) ? Number(key) - 1 : 'abcd'.indexOf(key);
    if (key.length === 1 && index >= 0 && index < body.options.length) choose(index);
  });

  return (
    <fieldset className="choices">
      <legend>
        <span className="exercise-task">{title}</span>
        <span className="exercise-question">{body.question}</span>
      </legend>
      {body.options.map((option, index) => {
        const isRight = isChecked && index === body.correct;
        const isMistake = isChecked && index === chosen && !isRight;
        return (
          <label key={option} className={`choice ${isRight ? 'is-right' : ''} ${isMistake ? 'is-mistake' : ''}`}>
            <input
              type="radio"
              name="choice"
              checked={chosen === index}
              aria-disabled={isChecked}
              onChange={() => choose(index)}
            />
            <span aria-hidden="true" className="choice-key">{index + 1}</span>
            <span className="choice-text">
              {option}
              {isRight && <span className="sr-only">, right answer</span>}
              {isMistake && <span className="sr-only">, your answer</span>}
            </span>
            {isRight && <Check size={22} aria-hidden="true" />}
            {isMistake && <X size={22} aria-hidden="true" />}
          </label>
        );
      })}
    </fieldset>
  );
}
