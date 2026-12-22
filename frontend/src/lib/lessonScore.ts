import type { LessonContentResponse } from './types';

export function scoreLesson(
  contents: Pick<LessonContentResponse, 'contentType'>[],
  correctSteps: Record<number, boolean>,
): number {
  const quizSteps = contents.flatMap((c, step) => (c.contentType.startsWith('QUIZ_') ? [step] : []));
  if (quizSteps.length === 0) return 100;
  const correctCount = quizSteps.filter((step) => correctSteps[step]).length;
  return Math.round((correctCount / quizSteps.length) * 100);
}
