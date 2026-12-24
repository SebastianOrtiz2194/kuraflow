import type { ExerciseContent, FillInTheBlankBody, LessonContentResponse, ReorderBody } from './types';

export function isExercise(content: LessonContentResponse): content is ExerciseContent {
  return content.contentType.startsWith('QUIZ_');
}

/** The share of exercises that were right, from 0 to 100. A lesson without exercises gives 100. */
export function scoreLesson(
  contents: Pick<LessonContentResponse, 'contentType'>[],
  rightSteps: Record<number, boolean>,
): number {
  const exercises = contents.flatMap(({ contentType }, step) => (contentType.startsWith('QUIZ_') ? [step] : []));
  if (exercises.length === 0) return 100;
  const right = exercises.filter(step => rightSteps[step]).length;
  return Math.round((right / exercises.length) * 100);
}

const BETWEEN_GAPS = ' ... ';
/** Two gaps next to each other, like "___ ___", belong to one answer. */
const GAP = /(?:_{2,}|＿+)(?:\s+(?:_{2,}|＿+))*/g;

/** The text around the gaps: two pieces have one gap between them. A gap in the translation stays text. */
export function splitSentence({ sentence, answer }: Pick<FillInTheBlankBody, 'sentence' | 'answer'>): string[] {
  const gaps = [...sentence.matchAll(GAP)].slice(0, answer.split(BETWEEN_GAPS).length);
  const pieces: string[] = [];
  let start = 0;
  for (const gap of gaps) {
    pieces.push(sentence.slice(start, gap.index));
    start = gap.index + gap[0].length;
  }
  return [...pieces, sentence.slice(start)];
}

/** Phones write curly quotes, and Japanese keyboards write wide letters and spaces. */
function plain(text: string): string {
  return text.normalize('NFKC').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
}

export function isRightAnswer(given: string[], { answer, alternatives = [] }: Pick<FillInTheBlankBody, 'answer' | 'alternatives'>): boolean {
  const typed = given.map(plain);
  return [answer, ...alternatives].some(accepted => {
    const parts = accepted.split(BETWEEN_GAPS).map(plain);
    return parts.join('|') === typed.join('|') || parts.join(' ') === typed.join(' ');
  });
}

/** Japanese has no spaces between words. */
export function joinWords(words: string[]): string {
  return words.join(/[\u3040-\u30ff\u4e00-\u9fff]/.test(words.join('')) ? '' : ' ');
}

/** Some lessons list the words in the right order already. That would give the answer away. */
export function mixedWords({ words, correct }: Pick<ReorderBody, 'words' | 'correct'>): string[] {
  return joinWords(words) === joinWords(correct) ? [...words].reverse() : words;
}

/** What to show after checking: the right answer, and why. */
export function solutionOf(exercise: ExerciseContent): { answer: string; note?: string } {
  switch (exercise.contentType) {
    case 'QUIZ_MCQ':
      return { answer: exercise.body.options[exercise.body.correct], note: exercise.body.explanation };
    case 'QUIZ_FILLBLANK':
      return { answer: exercise.body.answer.replace(BETWEEN_GAPS, ' … '), note: exercise.body.explanation };
    case 'QUIZ_REORDER':
      return { answer: joinWords(exercise.body.correct), note: exercise.body.translation };
  }
}
