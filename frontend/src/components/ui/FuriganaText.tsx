'use client';

import React from 'react';
import './FuriganaText.css';

interface FuriganaTextProps {
  text: string;
  reading?: string;
  pitchAccent?: string | number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function FuriganaText({ text, reading, pitchAccent, size = 'md', className = '' }: FuriganaTextProps) {
  const badge = pitchAccent !== undefined ? (
    <span className="pitch-accent-badge" title="Pitch Accent">
      [{pitchAccent}]
    </span>
  ) : null;

  if (!reading) {
    return (
      <span className={`furigana-text furigana-text--${size} ${className}`}>
        {text}
        {badge}
      </span>
    );
  }

  return (
    <span className={`furigana-wrapper ${className}`}>
      <ruby className={`furigana-text furigana-text--${size}`}>
        {text}
        <rp>(</rp>
        <rt className="furigana-reading">{reading}</rt>
        <rp>)</rp>
      </ruby>
      {badge}
    </span>
  );
}
