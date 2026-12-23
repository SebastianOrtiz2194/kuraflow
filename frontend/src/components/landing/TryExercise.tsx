import React, { useState } from 'react';
import type { SAMPLES } from './samples';

type SampleExercise = (typeof SAMPLES)['ja']['exercise'];

/** One real question. It says at once if the answer is right, and you can try again. */
export function TryExercise({ exercise, onRight }: { exercise: SampleExercise; onRight: () => void }) {
  const { question, options, correct, explanation, lang } = exercise;
  const [chosen, setChosen] = useState<number | null>(null);
  const isRight = chosen === correct;

  const choose = (index: number) => {
    setChosen(index);
    if (index === correct) onRight();
  };

  return (
    <div className="try-exercise">
      <p>Choose the missing word</p>
      <p lang={lang} className="try-question">
        {question[0]}<span className="try-gap"><span lang="en" className="sr-only"> gap </span></span>{question[1]}
      </p>
      <div role="group" aria-label="Answers" className="try-options">
        {options.map((option, index) => (
          <button key={option} type="button" lang={lang} aria-pressed={index === chosen} onClick={() => choose(index)}
            className={index === chosen ? (isRight ? 'is-right' : 'is-mistake') : undefined}>
            {option}
          </button>
        ))}
      </div>
      <p role="status" className="try-result">
        {chosen !== null && (isRight ? <><strong>Right.</strong> {explanation}</> : <><strong>Not this one.</strong> Try another.</>)}
      </p>
    </div>
  );
}
