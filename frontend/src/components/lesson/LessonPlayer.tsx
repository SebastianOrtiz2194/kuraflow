'use client';

import React, { useState, useCallback } from 'react';
import { LessonDetailResponse, ExplanationBody, ExampleBody, MCQBody, FillInTheBlankBody, ReorderBody } from '@/lib/types';
import { useQuizScore } from '@/lib/useQuizScore';
import { ExplanationRenderer } from './ExplanationRenderer';
import { ExampleRenderer } from './ExampleRenderer';
import { MultipleChoiceQuiz } from '../quiz/MultipleChoiceQuiz';
import { FillInTheBlankQuiz } from '../quiz/FillInTheBlankQuiz';
import { SentenceReorderingQuiz } from '../quiz/SentenceReorderingQuiz';
import { XPToast, ConfettiBurst, ScoreBar, StreakIndicator } from '../quiz/ScoreFeedback';
import { LessonComplete } from './LessonComplete';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Button } from '@/components/ui/Button';
import { saveLessonProgress } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { sounds } from '@/lib/soundEffects';
import { X } from 'lucide-react';
import './LessonPlayer.css';

const QUIZ_CONTENT_TYPES: ReadonlySet<string> = new Set(['QUIZ_MCQ', 'QUIZ_FILLBLANK', 'QUIZ_REORDER']);

interface LessonPlayerProps {
  lesson: LessonDetailResponse;
  onExit?: () => void;
}

export function LessonPlayer({ lesson, onExit }: LessonPlayerProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [solvedSteps, setSolvedSteps] = useState<ReadonlySet<number>>(new Set());
  const { checkNewBadges } = useToast();

  const quizScore = useQuizScore(lesson.xpReward);
  const [showXPToast, setShowXPToast] = useState(false);
  const [xpToastKey, setXpToastKey] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [streak, setStreak] = useState(0);

  const totalSteps = lesson.contents.length;
  const progress = totalSteps > 0 ? ((currentStep + 1) / totalSteps) * 100 : 0;
  const currentContent = lesson.contents[currentStep];
  const canGoNext = !QUIZ_CONTENT_TYPES.has(currentContent.contentType) || solvedSteps.has(currentStep);

  const goNext = useCallback(async () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      setIsComplete(true);
      sounds.playCelebration();
      const finalScore = quizScore.totalQuizSteps > 0 ? quizScore.score : 100;
      const finalXP = quizScore.totalQuizSteps > 0 ? quizScore.earnedXP : lesson.xpReward;
      
      await saveLessonProgress(lesson.id, {
        score: finalScore,
        xpEarned: finalXP,
      });

      setTimeout(() => {
        checkNewBadges();
      }, 1000);
    }
  }, [currentStep, totalSteps, lesson.id, lesson.xpReward, quizScore, checkNewBadges]);

  const goPrev = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  const handleRestart = useCallback(() => {
    setCurrentStep(0);
    setIsComplete(false);
    setSolvedSteps(new Set());
    quizScore.reset();
    setStreak(0);
  }, [quizScore]);

  const handleQuizCorrect = useCallback(() => {
    setSolvedSteps((prev) => new Set(prev).add(currentStep));
  }, [currentStep]);

  const handleQuizResult = useCallback((stepIndex: number, contentType: string, isCorrect: boolean) => {
    quizScore.recordAttempt(stepIndex, contentType, isCorrect);

    if (isCorrect) {
      sounds.playCorrect();
      setXpToastKey((prev) => prev + 1);
      setShowXPToast(true);
      setTimeout(() => setShowXPToast(false), 2000);

      setConfettiKey((prev) => prev + 1);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2200);

      setStreak((prev) => prev + 1);
    } else {
      sounds.playIncorrect();
      setStreak(0);
    }
  }, [quizScore]);

  if (isComplete) {
    return (
      <LessonComplete
        lessonTitle={lesson.title}
        xpEarned={quizScore.totalQuizSteps > 0 ? quizScore.earnedXP : lesson.xpReward}
        totalSteps={totalSteps}
        score={quizScore.totalQuizSteps > 0 ? quizScore.score : 100}
        firstTryCorrectCount={quizScore.perfectAnswers}
        totalQuizSteps={quizScore.totalQuizSteps}
        onRestart={handleRestart}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="lesson-player">
      <XPToast key={`xp-${xpToastKey}`} xpAmount={Math.round(lesson.xpReward / Math.max(quizScore.totalQuizSteps, 1))} visible={showXPToast} />
      <ConfettiBurst key={`conf-${confettiKey}`} active={showConfetti} />

      <header className="lesson-player-header">
        <button className="lesson-exit-btn" onClick={onExit} aria-label="Exit lesson">
          <X size={20} />
        </button>

        <div className="lesson-progress-wrapper">
          <ProgressBar
            value={progress}
            variant="primary"
            size="sm"
          />
        </div>

        <span className="lesson-step-counter">
          {currentStep + 1} / {totalSteps}
        </span>
      </header>

      <div className="lesson-meta-bar">
        <h1 className="lesson-player-title">{lesson.title}</h1>
        <div className="lesson-meta-pills">
          <StreakIndicator streak={streak} />
          <span className="meta-pill">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="7" cy="7" r="6" />
              <path d="M7 3.5V7L9.5 8.5" />
            </svg>
            {lesson.estimatedMinutes} min
          </span>
          <span className="meta-pill meta-pill--xp">
            +{lesson.xpReward} XP
          </span>
        </div>
      </div>

      {quizScore.totalQuizSteps > 0 && (
        <div className="lesson-score-bar-wrapper">
          <ScoreBar
            score={quizScore.score}
            correctCount={quizScore.attempts.filter((a) => a.isCorrect).length}
            totalQuizSteps={quizScore.totalQuizSteps}
          />
        </div>
      )}

      <div className="lesson-content-area" key={currentStep}>
        {renderContent(currentContent, currentStep, handleQuizCorrect, handleQuizResult)}
      </div>

      <footer className="lesson-nav-footer">
        <Button
          variant="outline"
          onClick={goPrev}
          disabled={currentStep === 0}
          className="lesson-nav-btn"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 3L5 8L10 13" />
          </svg>
          Previous
        </Button>

        <Button
          variant="primary"
          onClick={goNext}
          disabled={!canGoNext}
          className={`lesson-nav-btn lesson-nav-btn--next ${!canGoNext ? 'locked' : ''}`}
        >
          {currentStep === totalSteps - 1 ? 'Complete' : 'Next'}
          {currentStep < totalSteps - 1 && (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3L11 8L6 13" />
            </svg>
          )}
          {currentStep === totalSteps - 1 && (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8.5L6.5 12L13 4" />
            </svg>
          )}
        </Button>
      </footer>
    </div>
  );
}

function renderContent(
  content: LessonDetailResponse['contents'][0], 
  stepIndex: number,
  onCorrect: () => void,
  onResult: (stepIndex: number, contentType: string, isCorrect: boolean) => void
) {
  switch (content.contentType) {
    case 'EXPLANATION':
      return (
        <ExplanationRenderer
          title={content.title}
          body={content.body as ExplanationBody}
        />
      );
    case 'EXAMPLE':
      return (
        <ExampleRenderer
          title={content.title}
          body={content.body as ExampleBody}
        />
      );
    case 'QUIZ_MCQ':
      return (
        <MultipleChoiceQuiz
          body={content.body as MCQBody}
          onCorrect={onCorrect}
          onResult={(isCorrect) => onResult(stepIndex, content.contentType, isCorrect)}
        />
      );
    case 'QUIZ_FILLBLANK':
      return (
        <FillInTheBlankQuiz
          body={content.body as FillInTheBlankBody}
          onCorrect={onCorrect}
          onResult={(isCorrect) => onResult(stepIndex, content.contentType, isCorrect)}
        />
      );
    case 'QUIZ_REORDER':
      return (
        <SentenceReorderingQuiz
          body={content.body as ReorderBody}
          onCorrect={onCorrect}
          onResult={(isCorrect) => onResult(stepIndex, content.contentType, isCorrect)}
        />
      );
    default:
      return (
        <div className="unsupported-content">
          <p>Content type &quot;{content.contentType}&quot; is not yet supported.</p>
        </div>
      );
  }
}
