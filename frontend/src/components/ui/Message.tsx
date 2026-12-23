import React from 'react';
import { Cat, type CatMood } from '@/components/brand/Cat';
import './Message.css';

interface MessageProps {
  mood: CatMood;
  title: string;
  text: string;
  /** What to do now: a button or a link. */
  children?: React.ReactNode;
}

/** A page that has nothing to show: it failed, or it is empty. */
export function Message({ mood, title, text, children }: MessageProps) {
  return (
    <div className="message">
      <Cat mood={mood} size={140} />
      <h1>{title}</h1>
      <p>{text}</p>
      {children}
    </div>
  );
}
