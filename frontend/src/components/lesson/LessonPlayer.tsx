import React, { useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { saveLessonProgress } from '@/lib/api';
import { signOf } from '@/lib/courseProgress';
import { isExercise, scoreLesson } from '@/lib/exercises';
import type { LessonDetailResponse } from '@/lib/types';
import { LessonComplete, type SaveState } from './LessonComplete';
import { StepPlayer, type StepResults } from './StepPlayer';

/** The steps of a lesson, and then its result. The first answer counts for the score. */
export function LessonPlayer({ lesson, onRestart }: { lesson: LessonDetailResponse; onRestart: () => void }) {
  const { checkNewBadges } = useToast();
  const [results, setResults] = useState<StepResults | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'saving' });

  const save = async ({ rightSteps, seconds }: StepResults) => {
    setSaveState({ status: 'saving' });
    try {
      const { xpAwarded } = await saveLessonProgress(lesson.id, { score: scoreLesson(lesson.contents, rightSteps), seconds });
      setSaveState({ status: 'saved', xp: xpAwarded });
      // Badges are given a moment after the lesson is saved.
      setTimeout(checkNewBadges, 1500);
    } catch (error) {
      console.error('The lesson could not be saved:', error);
      setSaveState({ status: 'failed' });
    }
  };

  if (results) {
    return (
      <LessonComplete
        lesson={lesson}
        right={Object.values(results.rightSteps).filter(Boolean).length}
        exercises={lesson.contents.filter(isExercise).length}
        saveState={saveState}
        onSaveAgain={() => save(results)}
        onRestart={onRestart}
      />
    );
  }

  return (
    <StepPlayer
      title={lesson.title}
      steps={lesson.contents}
      sign={signOf(lesson)}
      leaveLabel="Leave the lesson"
      finishLabel="Finish lesson"
      onFinish={finished => {
        setResults(finished);
        save(finished);
      }}
    />
  );
}
