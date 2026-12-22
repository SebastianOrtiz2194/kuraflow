import { describe, expect, it } from 'vitest';
import { scoreLesson } from './lessonScore';

const explanation = { contentType: 'EXPLANATION' } as const;
const multipleChoice = { contentType: 'QUIZ_MCQ' } as const;
const wordOrder = { contentType: 'QUIZ_REORDER' } as const;

describe('scoreLesson', () => {
  it('gives 100 when every quiz is right, even after an explanation step', () => {
    expect(scoreLesson([explanation, multipleChoice, wordOrder], { 1: true, 2: true })).toBe(100);
  });

  it('counts only the quizzes answered correctly', () => {
    expect(scoreLesson([explanation, multipleChoice, explanation, wordOrder], { 1: false, 3: true })).toBe(50);
  });

  it('counts an unanswered quiz as wrong', () => {
    expect(scoreLesson([multipleChoice, wordOrder, wordOrder], { 0: true })).toBe(33);
  });

  it('gives 100 to a lesson without quizzes', () => {
    expect(scoreLesson([explanation], {})).toBe(100);
  });
});
