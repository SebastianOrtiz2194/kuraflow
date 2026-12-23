import React, { useState } from 'react';
import { joinWords, mixedWords } from '@/lib/exercises';
import type { ReorderBody } from '@/lib/types';
import { useShortcuts } from '@/lib/useShortcuts';
import type { ExerciseProps } from './LessonPlayer';

/** Keys: the number of a word adds it, and Backspace takes the last one away. */
export function OrderExercise({ body, title, isChecked, onAnswer }: ExerciseProps<ReorderBody>) {
  const words = mixedWords(body);
  /** Positions in `words`, because a word can be there twice. */
  const [placed, setPlaced] = useState<number[]>([]);
  const sentence = placed.map(index => words[index]);
  const isRight = joinWords(sentence) === joinWords(body.correct);

  const place = (next: number[]) => {
    if (isChecked) return;
    setPlaced(next);
    const isComplete = next.length === words.length;
    onAnswer(isComplete ? joinWords(next.map(index => words[index])) === joinWords(body.correct) : null);
  };

  useShortcuts(event => {
    const index = Number(event.key) - 1;
    if (index >= 0 && index < words.length && !placed.includes(index)) place([...placed, index]);
    if (event.key === 'Backspace') place(placed.slice(0, -1));
  });

  return (
    <>
      <p className="exercise-task">{title}</p>
      <div
        role="group"
        aria-label="Your sentence"
        className={`sentence ${isChecked ? (isRight ? 'is-right' : 'is-mistake') : ''}`}
      >
        {placed.length === 0 && <span className="sentence-empty">Pick the words in the right order</span>}
        {placed.map(index => (
          <button
            key={index}
            type="button"
            className="word"
            aria-disabled={isChecked}
            onClick={() => place(placed.filter(other => other !== index))}
          >
            <span className="sr-only">Take away </span>{words[index]}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Words" className="words">
        {words.map((word, index) => (
          <button
            key={index}
            type="button"
            className="word"
            disabled={placed.includes(index)}
            onClick={() => place([...placed, index])}
          >
            <span aria-hidden="true" className="choice-key">{index + 1}</span>{word}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">{placed.length > 0 && joinWords(sentence)}</p>
    </>
  );
}
