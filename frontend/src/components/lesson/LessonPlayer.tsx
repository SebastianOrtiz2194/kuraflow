import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { Cat } from '@/components/brand/Cat';
import { useToast } from '@/components/ui/Toast';
import { saveLessonProgress } from '@/lib/api';
import { signOf } from '@/lib/courseProgress';
import { isExercise, scoreLesson, solutionOf } from '@/lib/exercises';
import { sounds } from '@/lib/soundEffects';
import type { LessonContentResponse, LessonDetailResponse } from '@/lib/types';
import { useShortcuts } from '@/lib/useShortcuts';
import { ChoiceExercise } from './ChoiceExercise';
import { Example } from './Example';
import { Explanation } from './Explanation';
import { GapExercise } from './GapExercise';
import { LessonComplete, type SaveState } from './LessonComplete';
import { OrderExercise } from './OrderExercise';
import './LessonPlayer.css';

export interface ExerciseProps<Body> {
  body: Body;
  title: string;
  isChecked: boolean;
  /** Says if the answer is right. Null while there is nothing to check. */
  onAnswer: (isRight: boolean | null) => void;
}

const TITLES: Record<LessonContentResponse['contentType'], string> = {
  EXPLANATION: 'How it works',
  EXAMPLE: 'Example',
  QUIZ_MCQ: 'Choose the right answer',
  QUIZ_FILLBLANK: 'Fill in the gap',
  QUIZ_REORDER: 'Build the sentence',
};

function StepContent({ content, sign, isChecked, onAnswer }: {
  content: LessonContentResponse;
  sign: string;
} & Pick<ExerciseProps<unknown>, 'isChecked' | 'onAnswer'>) {
  const title = content.title || TITLES[content.contentType];
  switch (content.contentType) {
    case 'EXPLANATION':
      return <Explanation body={content.body} title={title} sign={sign} />;
    case 'EXAMPLE':
      return <Example body={content.body} title={title} />;
    case 'QUIZ_MCQ':
      return <ChoiceExercise body={content.body} title={title} isChecked={isChecked} onAnswer={onAnswer} />;
    case 'QUIZ_FILLBLANK':
      return <GapExercise body={content.body} title={title} isChecked={isChecked} onAnswer={onAnswer} />;
    case 'QUIZ_REORDER':
      return <OrderExercise body={content.body} title={title} isChecked={isChecked} onAnswer={onAnswer} />;
  }
}

/** One step at a time: read, answer, see why, go on. The first answer counts for the score. */
export function LessonPlayer({ lesson, onRestart }: { lesson: LessonDetailResponse; onRestart: () => void }) {
  const router = useRouter();
  const { checkNewBadges } = useToast();
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const [rightSteps, setRightSteps] = useState<Record<number, boolean>>({});
  const [saveState, setSaveState] = useState<SaveState | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const content = lesson.contents[step];
  const total = lesson.contents.length;
  const needsCheck = isExercise(content) && !isChecked;
  const solution = isChecked && isExercise(content) ? solutionOf(content) : null;

  const save = async () => {
    setSaveState({ status: 'saving' });
    try {
      const { xpAwarded } = await saveLessonProgress(lesson.id, { score: scoreLesson(lesson.contents, rightSteps) });
      setSaveState({ status: 'saved', xp: xpAwarded });
      // Badges are given a moment after the lesson is saved.
      setTimeout(checkNewBadges, 1500);
    } catch (error) {
      console.error('The lesson could not be saved:', error);
      setSaveState({ status: 'failed' });
    }
  };

  const goOn = (event: React.FormEvent) => {
    event.preventDefault();
    if (needsCheck) {
      if (answer === null) return;
      setIsChecked(true);
      setRightSteps(before => ({ ...before, [step]: answer }));
      if (answer) sounds.playCorrect();
      else sounds.playIncorrect();
    } else if (step < total - 1) {
      setStep(step + 1);
      setAnswer(null);
      setIsChecked(false);
    } else {
      sounds.playCelebration();
      save();
    }
  };

  useShortcuts(event => {
    const isOnControl = event.target instanceof HTMLElement && event.target.closest('a, button, input');
    if (event.key === 'Enter' && !isOnControl) form.current?.requestSubmit();
  });

  // Each step starts at its top: in the field if there is one, so you can write at once.
  useEffect(() => {
    window.scrollTo(0, 0);
    const field = stage.current?.querySelector<HTMLElement>('input[type="text"]') ?? stage.current;
    field?.focus({ preventScroll: true });
  }, [step]);

  if (saveState) {
    const exercises = lesson.contents.filter(isExercise).length;
    return (
      <LessonComplete
        lesson={lesson}
        right={Object.values(rightSteps).filter(Boolean).length}
        exercises={exercises}
        saveState={saveState}
        onSaveAgain={save}
        onRestart={onRestart}
      />
    );
  }

  return (
    <form ref={form} className="lesson" onSubmit={goOn}>
      <header className="lesson-header">
        <button
          type="button"
          className="lesson-leave"
          aria-label="Leave the lesson"
          onClick={() => (window.history.length > 1 ? router.back() : router.push('/dashboard'))}
        >
          <X size={24} aria-hidden="true" />
        </button>
        <h1>{lesson.title}</h1>
        <p>Step {step + 1} of {total}</p>
        <div aria-hidden="true" className="lesson-steps">
          {lesson.contents.map((item, index) => (
            <span key={item.id} className={index < step || (index === step && isChecked) ? 'is-done' : index === step ? 'is-now' : ''} />
          ))}
        </div>
      </header>

      <div ref={stage} key={content.id} tabIndex={-1} role="group" aria-label={`Step ${step + 1} of ${total}`} className="lesson-stage">
        <StepContent content={content} sign={signOf(lesson)} isChecked={isChecked} onAnswer={setAnswer} />
      </div>

      <footer className={`lesson-footer ${solution ? (answer ? 'is-right' : 'is-mistake') : ''}`}>
        <div className="lesson-footer-inner">
          <div role="status" className="lesson-result">
            {solution && (
              <>
                <Cat mood={answer ? 'happy' : 'oops'} size={62} />
                <div>
                  <p className="lesson-result-title">{answer ? 'That’s right' : <>The answer is “{solution.answer}”</>}</p>
                  {solution.note && <p>{solution.note}</p>}
                </div>
              </>
            )}
          </div>
          <button type="submit" className="btn btn-primary btn-lg" disabled={needsCheck && answer === null}>
            {needsCheck ? 'Check' : step < total - 1 ? 'Continue' : 'Finish lesson'}
          </button>
        </div>
      </footer>
    </form>
  );
}
