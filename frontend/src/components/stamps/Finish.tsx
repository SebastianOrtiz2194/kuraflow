import React from 'react';
import { chosenCourse } from '@/lib/courses';
import { todayOf, weekdayOf } from '@/lib/studyDays';
import { InkTexture, Stamp } from './Stamp';
import { stampsOf } from './WeekStamps';
import './Finish.css';

interface FinishProps {
  title: string;
  note?: string;
  actions: React.ReactNode;
  children: React.ReactNode;
}

/** The end of a lesson or a review puts the stamp of the day on the page. */
export function Finish({ title, note, actions, children }: FinishProps) {
  const art = stampsOf(chosenCourse())[weekdayOf(todayOf([]))];
  return (
    <div className="finish">
      <InkTexture />
      <div className="finish-stamp"><Stamp kind="studied" art={art} size={188} rotate={-8} texture /></div>
      <h1>{title}</h1>
      {children}
      <div role="status">{note && <p className="finish-note">{note}</p>}</div>
      <div className="finish-actions">{actions}</div>
    </div>
  );
}
