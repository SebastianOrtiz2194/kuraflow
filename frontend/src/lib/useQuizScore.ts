'use client';

import { useState, useCallback, useMemo } from 'react';

export interface QuizAttempt {
  stepIndex: number;
  contentType: string;
  isCorrect: boolean;
  attempts: number;
  timestamp: number;
}

export interface QuizScoreState {
  attempts: QuizAttempt[];
  perfectAnswers: number;
  totalQuizSteps: number;
  score: number;
  earnedXP: number;
}

function retryWeight(attempts: number): number {
  if (attempts === 1) return 1;
  if (attempts === 2) return 0.5;
  return 0.25;
}

export function useQuizScore(lessonXP: number) {
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [retryCounters, setRetryCounters] = useState<Record<number, number>>({});

  const recordAttempt = useCallback((stepIndex: number, contentType: string, isCorrect: boolean) => {
    setRetryCounters((prev) => {
      const current = prev[stepIndex] ?? 0;
      return { ...prev, [stepIndex]: current + 1 };
    });

    setAttempts((prev) => {
      const existing = prev.findIndex((a) => a.stepIndex === stepIndex);
      const attemptCount = (retryCounters[stepIndex] ?? 0) + 1;
      const entry: QuizAttempt = {
        stepIndex,
        contentType,
        isCorrect,
        attempts: attemptCount,
        timestamp: Date.now(),
      };

      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = entry;
        return updated;
      }
      return [...prev, entry];
    });
  }, [retryCounters]);

  const state = useMemo<QuizScoreState>(() => {
    const correctAttempts = attempts.filter((a) => a.isCorrect);
    const totalQuizSteps = attempts.length;
    const perfectAnswers = correctAttempts.filter((a) => a.attempts === 1).length;

    const totalWeight = correctAttempts.reduce((sum, attempt) => sum + retryWeight(attempt.attempts), 0);

    const score = totalQuizSteps > 0 ? Math.round((totalWeight / totalQuizSteps) * 100) : 100;
    const earnedXP = Math.round(lessonXP * (score / 100));

    return {
      attempts,
      perfectAnswers,
      totalQuizSteps,
      score,
      earnedXP,
    };
  }, [attempts, lessonXP]);

  const reset = useCallback(() => {
    setAttempts([]);
    setRetryCounters({});
  }, []);

  return { ...state, recordAttempt, reset };
}
