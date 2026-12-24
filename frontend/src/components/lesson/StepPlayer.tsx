import React, { useEffect, useRef, useState } from 'react';
import { Cat } from '@/components/brand/Cat';
import { FocusLayout } from '@/components/layout/FocusLayout';
import { isExercise, solutionOf } from '@/lib/exercises';
import { sounds } from '@/lib/soundEffects';
import type { LessonContentResponse } from '@/lib/types';
import { useShortcuts } from '@/lib/useShortcuts';
import { ChoiceExercise } from './ChoiceExercise';
import { Example } from './Example';
import { Explanation } from './Explanation';
import { GapExercise } from './GapExercise';
import { OrderExercise } from './OrderExercise';
import './StepPlayer.css';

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

export interface StepResults {
  /** The exercises by their position, and if the first answer was right. */
  rightSteps: Record<number, boolean>;
  seconds: number;
}

interface StepPlayerProps {
  title: string;
  steps: LessonContentResponse[];
  /** The character in the corner of an explanation. */
  sign: string;
  leaveLabel: string;
  finishLabel: string;
  onFinish: (results: StepResults) => void;
}

/** One step at a time: read, answer, see why, go on. The first answer counts for the score. */
export function StepPlayer({ title, steps, sign, leaveLabel, finishLabel, onFinish }: StepPlayerProps) {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const [rightSteps, setRightSteps] = useState<Record<number, boolean>>({});
  const form = useRef<HTMLFormElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const startedAt = useRef(0);

  const content = steps[step];
  const total = steps.length;
  const needsCheck = isExercise(content) && !isChecked;
  const solution = isChecked && isExercise(content) ? solutionOf(content) : null;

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
      onFinish({ rightSteps, seconds: Math.round((performance.now() - startedAt.current) / 1000) });
    }
  };

  useShortcuts(event => {
    const isOnControl = event.target instanceof HTMLElement && event.target.closest('a, button, input');
    if (event.key === 'Enter' && !isOnControl) form.current?.requestSubmit();
  });

  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  // Each step starts at its top: in the field if there is one, so you can write at once.
  useEffect(() => {
    window.scrollTo(0, 0);
    const field = stage.current?.querySelector<HTMLElement>('input[type="text"]') ?? stage.current;
    field?.focus({ preventScroll: true });
  }, [step]);

  return (
    <form ref={form} onSubmit={goOn}>
      <FocusLayout
        title={title}
        position={`Step ${step + 1} of ${total}`}
        total={total}
        done={step + (isChecked ? 1 : 0.5)}
        leaveLabel={leaveLabel}
        leaveTo="/dashboard"
        tone={solution ? (answer ? 'right' : 'mistake') : undefined}
        actions={
          <>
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
            <button type="submit" className="btn btn-primary btn-lg lesson-go" disabled={needsCheck && answer === null}>
              {needsCheck ? 'Check' : step < total - 1 ? 'Continue' : finishLabel}
            </button>
          </>
        }
      >
        <div ref={stage} key={content.id} tabIndex={-1} role="group" aria-label={`Step ${step + 1} of ${total}`} className="lesson-step">
          <StepContent content={content} sign={sign} isChecked={isChecked} onAnswer={setAnswer} />
        </div>
      </FocusLayout>
    </form>
  );
}
