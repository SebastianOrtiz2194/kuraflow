import React from 'react';
import { Cat, type CatMood } from '@/components/brand/Cat';
import './Message.css';

interface MessageProps {
  mood: CatMood;
  title: string;
  text: string;
  /** Inside a page that has its own title. */
  small?: boolean;
  /** What to do now: a button or a link. */
  children?: React.ReactNode;
}

/** A page that has nothing to show: it failed, or it is empty. */
export function Message({ mood, title, text, small = false, children }: MessageProps) {
  const Title = small ? 'h2' : 'h1';
  return (
    <div className={`message ${small ? 'is-small' : ''}`}>
      <Cat mood={mood} size={small ? 104 : 140} />
      <Title className="message-title">{title}</Title>
      <p>{text}</p>
      {children}
    </div>
  );
}
