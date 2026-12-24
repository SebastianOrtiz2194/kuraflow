import React, { useEffect, useRef } from 'react';
import { ListenButton } from '@/components/ui/ListenButton';
import type { FlashcardResponse } from '@/lib/types';
import './StudyCard.css';

const isJapanese = (text: string) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(text);

function sizeOf(text: string): 'word' | 'phrase' | 'sentence' {
  const width = isJapanese(text) ? text.length * 2 : text.length;
  if (width <= 14) return 'word';
  return width <= 32 ? 'phrase' : 'sentence';
}

/** A folded card: the word is on the front, and it opens downwards to show the answer below it. */
export function StudyCard({ card, isOpen }: { card: Pick<FlashcardResponse, 'front' | 'back'>; isOpen: boolean }) {
  const { front, back } = card;
  const answer = useRef<HTMLDivElement>(null);
  const sound = front.reading && front.reading !== front.text ? front.reading : front.pronunciation;

  useEffect(() => {
    if (isOpen) answer.current?.focus({ preventScroll: true });
  }, [isOpen]);

  return (
    <article className={`study-card ${isOpen ? 'is-open' : ''}`}>
      <div className="study-card-front">
        <p lang={isJapanese(front.text) ? 'ja' : 'en'} className={`study-card-${sizeOf(front.text)}`}>{front.text}</p>
        <ListenButton text={front.reading || front.text} lang={isJapanese(front.text) ? 'ja-JP' : 'en-US'} />
      </div>
      {isOpen && (
        <div ref={answer} tabIndex={-1} role="group" aria-label="Answer" className="study-card-answer">
          {sound && <p lang={front.reading ? 'ja' : undefined} className="study-card-sound">{sound}</p>}
          <p className="study-card-meaning">{back.text}</p>
          {back.example && <p>{back.example}</p>}
          {back.notes && <p className="study-card-notes">{back.notes}</p>}
        </div>
      )}
    </article>
  );
}
