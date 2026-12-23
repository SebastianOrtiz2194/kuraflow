'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FlashcardResponse } from '@/lib/types';
import { AudioPlayer } from '@/components/ui/AudioPlayer';
import { nextReviewLabel } from '@/lib/reviewDates';
import { sounds } from '@/lib/soundEffects';
import './Flashcard.css';

const RATINGS = [
  { key: '1', label: 'Again', className: 'again', quality: 1 },
  { key: '2', label: 'Hard', className: 'hard', quality: 3 },
  { key: '3', label: 'Good', className: 'good', quality: 4 },
  { key: '4', label: 'Easy', className: 'easy', quality: 5 },
] as const;

interface FlashcardProps {
  card: FlashcardResponse;
  daysByQuality?: Record<number, number>;
  onReview: (quality: number) => void;
}

export function Flashcard({ card, daysByQuality, onReview }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const [prevCardId, setPrevCardId] = useState(card.id);
  if (card.id !== prevCardId) {
    setPrevCardId(card.id);
    setIsFlipped(false);
  }

  const handleFlip = useCallback(() => {
    sounds.playFlip();
    setIsFlipped(true);
  }, []);

  const handleRate = useCallback(
    (quality: number) => {
      if (quality >= 4) {
        sounds.playCorrect();
      } else {
        sounds.playIncorrect();
      }
      setIsFlipped(false);
      onReview(quality);
    },
    [onReview]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (!isFlipped) {
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          handleFlip();
        }
      } else {
        const rating = RATINGS.find((r) => r.key === e.key);
        if (rating) {
          e.preventDefault();
          handleRate(rating.quality);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFlipped, handleFlip, handleRate]);

  return (
    <div className="flashcard-container">
      <div
        className={`flashcard ${isFlipped ? 'flipped' : ''}`}
        onClick={!isFlipped ? handleFlip : undefined}
        role="button"
        tabIndex={0}
        aria-label="Flashcard. Click or press space to flip."
        onKeyDown={(e) => {
          if (!isFlipped && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleFlip();
          }
        }}
      >
        <div className="flashcard-inner">
          <div className="flashcard-front">
            <div className="flashcard-audio-wrap" onClick={(e) => e.stopPropagation()}>
              <AudioPlayer
                src={card.front.audioUrl}
                text={card.front.reading || card.front.text}
                compact
              />
            </div>
            {card.front.reading && (
              <div className="flashcard-reading">{card.front.reading}</div>
            )}
            <div className="flashcard-text">{card.front.text}</div>
            {!isFlipped && (
              <div className="flashcard-hint">
                <span>Tap or press</span> <kbd className="kbd-shortcut">Space</kbd> <span>to reveal</span>
              </div>
            )}
          </div>

          <div className="flashcard-back">
            <div className="flashcard-audio-wrap" onClick={(e) => e.stopPropagation()}>
              <AudioPlayer
                text={card.back.text}
                compact
              />
            </div>
            <div className="flashcard-text-back">{card.back.text}</div>
            {card.back.example && (
              <div className="flashcard-example">
                <strong>Example:</strong> {card.back.example}
              </div>
            )}
            {card.back.notes && (
              <div className="flashcard-notes">
                <strong>Notes:</strong> {card.back.notes}
              </div>
            )}
          </div>
        </div>
      </div>

      {isFlipped && (
        <div className="flashcard-actions">
          {RATINGS.map((rating) => (
            <button key={rating.key} className={`btn-rate ${rating.className}`} onClick={() => handleRate(rating.quality)}>
              <div className="rate-btn-top">
                <span className="rate-label">{rating.label}</span>
                <kbd className="rate-kbd">{rating.key}</kbd>
              </div>
              {daysByQuality && <span className="rate-desc">{nextReviewLabel(daysByQuality[rating.quality])}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
