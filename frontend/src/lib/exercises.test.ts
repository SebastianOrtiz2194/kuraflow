import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isExercise, isRightAnswer, joinWords, mixedWords, scoreLesson, solutionOf, splitSentence } from './exercises';
import type { ExerciseContent, LessonContentResponse } from './types';

const explanation = { contentType: 'EXPLANATION' } as const;
const choice = { contentType: 'QUIZ_MCQ' } as const;
const order = { contentType: 'QUIZ_REORDER' } as const;

describe('scoreLesson', () => {
  it('gives 100 when every exercise is right, even after an explanation step', () => {
    expect(scoreLesson([explanation, choice, order], { 1: true, 2: true })).toBe(100);
  });

  it('counts only the exercises that were right', () => {
    expect(scoreLesson([explanation, choice, explanation, order], { 1: false, 3: true })).toBe(50);
  });

  it('counts an exercise without an answer as wrong', () => {
    expect(scoreLesson([choice, order, order], { 0: true })).toBe(33);
  });

  it('gives 100 to a lesson without exercises', () => {
    expect(scoreLesson([explanation], {})).toBe(100);
  });
});

describe('splitSentence', () => {
  it('finds one gap', () => {
    expect(splitSentence({ sentence: 'She ___ to work.', answer: 'goes' })).toEqual(['She ', ' to work.']);
  });

  it('finds a gap for each part of the answer', () => {
    expect(splitSentence({ sentence: 'Let me ___ it ___ online.', answer: 'look ... up' })).toEqual(['Let me ', ' it ', ' online.']);
  });

  it('treats two gaps in a row as one', () => {
    expect(splitSentence({ sentence: 'When did you ___ ___ from work?', answer: 'get back' })).toEqual(['When did you ', ' from work?']);
  });

  it('reads Japanese gaps and leaves the one in the translation', () => {
    expect(splitSentence({ sentence: '最新の＿＿＿を調べた。(I looked up the ___.)', answer: '情報' }))
      .toEqual(['最新の', 'を調べた。(I looked up the ___.)']);
  });
});

describe('isRightAnswer', () => {
  it('ignores capital letters, extra spaces and the kind of quote', () => {
    expect(isRightAnswer(['  Didn’t  like '], { answer: "didn't like" })).toBe(true);
  });

  it('accepts the other answers of the lesson', () => {
    expect(isRightAnswer(['かいて'], { answer: '書いて', alternatives: ['かいて'] })).toBe(true);
    expect(isRightAnswer(['よんで'], { answer: '書いて', alternatives: ['かいて'] })).toBe(false);
  });

  it('needs every gap', () => {
    const body = { answer: 'look ... up', alternatives: ['look up'] };
    expect(isRightAnswer(['look', 'up'], body)).toBe(true);
    expect(isRightAnswer(['up', 'look'], body)).toBe(false);
    expect(isRightAnswer(['look', ''], body)).toBe(false);
  });
});

describe('words in order', () => {
  it('joins Japanese without spaces', () => {
    expect(joinWords(['コーヒー', 'を', 'のみます'])).toBe('コーヒーをのみます');
    expect(joinWords(['They', 'drink', 'coffee.'])).toBe('They drink coffee.');
  });

  it('never starts with the right order', () => {
    expect(mixedWords({ words: ['弟', 'に', 'ケーキ'], correct: ['弟', 'に', 'ケーキ'] })).toEqual(['ケーキ', 'に', '弟']);
    expect(mixedWords({ words: ['b', 'a'], correct: ['a', 'b'] })).toEqual(['b', 'a']);
  });
});

describe('the lessons in the project', () => {
  const folder = join(__dirname, '../../../services/content-service/src/main/resources/seed-data');
  const lessons: { title: string; content: LessonContentResponse[] }[] = [];
  const collect = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(collect);
    if (value === null || typeof value !== 'object') return;
    if ('content' in value && 'title' in value) lessons.push(value as (typeof lessons)[number]);
    Object.values(value).forEach(collect);
  };
  readdirSync(folder).filter(name => name.endsWith('.json'))
    .forEach(name => collect(JSON.parse(readFileSync(join(folder, name), 'utf8'))));

  const exercises = lessons.flatMap(lesson =>
    lesson.content.filter(isExercise).map(exercise => [`${lesson.title}: ${exercise.title}`, exercise] as [string, ExerciseContent])
  );

  it('are all here', () => {
    expect(lessons).toHaveLength(88);
    expect(exercises.length).toBeGreaterThan(170);
  });

  it.each(exercises)('%s can be solved', (_, exercise) => {
    expect(solutionOf(exercise).answer).toBeTruthy();
    if (exercise.contentType === 'QUIZ_FILLBLANK') {
      const parts = exercise.body.answer.split(' ... ');
      expect(splitSentence(exercise.body)).toHaveLength(parts.length + 1);
      expect(isRightAnswer(parts, exercise.body)).toBe(true);
    }
    if (exercise.contentType === 'QUIZ_REORDER') {
      const words = mixedWords(exercise.body);
      expect(joinWords(words)).not.toBe(joinWords(exercise.body.correct));
      expect([...words].sort()).toEqual([...exercise.body.correct].sort());
    }
  });
});
