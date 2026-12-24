import React, { useState } from 'react';
import Link from 'next/link';
import { StepPlayer } from '@/components/lesson/StepPlayer';
import { Finish } from '@/components/stamps/Finish';
import { Button } from '@/components/ui/Button';
import { recordPractice } from '@/lib/api';
import type { ExerciseContent } from '@/lib/types';

type SaveState = 'saving' | 'saved' | 'failed';

const NOTES: Record<SaveState, string> = {
  saving: 'Saving your practice',
  saved: 'Today counts for your streak',
  failed: 'Your practice isn’t saved, so today may have no stamp. Check your connection.',
};

function resultWords(right: number, total: number): string {
  if (right === total) return 'You knew all of them.';
  return right * 2 >= total ? 'Nice. Another round brings a new mix.' : 'These need a bit more time. Another round brings a new mix.';
}

/** Mixed exercises of finished lessons. They earn no XP, but they are a day of study. */
export function PracticeQuiz({ exercises, onRestart }: { exercises: ExerciseContent[]; onRestart: () => void }) {
  const [right, setRight] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saving');

  const save = () => {
    setSaveState('saving');
    recordPractice().then(() => setSaveState('saved'), () => setSaveState('failed'));
  };

  if (right !== null) {
    return (
      <Finish
        title="Practice done"
        note={NOTES[saveState]}
        actions={
          <>
            {saveState === 'failed' && <Button size="lg" onClick={save}>Save again</Button>}
            <Button size="lg" variant={saveState === 'failed' ? 'outline' : 'primary'} onClick={onRestart}>Another round</Button>
            <Link href="/dashboard" className="btn btn-ghost btn-lg">Back to the dashboard</Link>
          </>
        }
      >
        <h2>{right} of {exercises.length} right</h2>
        <p>{resultWords(right, exercises.length)}</p>
      </Finish>
    );
  }

  return (
    <StepPlayer
      title="Practice"
      steps={exercises}
      sign=""
      leaveLabel="Leave the practice"
      finishLabel="See the result"
      onFinish={({ rightSteps }) => {
        setRight(Object.values(rightSteps).filter(Boolean).length);
        save();
      }}
    />
  );
}
