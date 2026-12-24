'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Cat } from '@/components/brand/Cat';
import { Logo } from '@/components/brand/Logo';
import { StudyCard } from '@/components/flashcards/StudyCard';
import { Scene } from '@/components/route/Scene';
import { InkTexture, Stamp } from '@/components/stamps/Stamp';
import { stampsOf } from '@/components/stamps/WeekStamps';
import { Button } from '@/components/ui/Button';
import { Segments } from '@/components/ui/Segments';
import { chooseCourse, COURSES, type Course } from '@/lib/courses';
import { useChosenCourse } from '@/lib/useChosenCourse';
import { WEEKDAYS } from '@/lib/weekdays';
import { SAMPLES } from './samples';
import { TryExercise } from './TryExercise';
import './Landing.css';

const COURSE_OPTIONS = Object.values(COURSES).map(({ code, name }) => ({ id: code, label: name }));

/** The week of the example: four days are done, and today is Friday. */
const TODAY = 4;

function StartLink() {
  return <Link href="/register" className="btn btn-primary btn-lg">Start learning</Link>;
}

/** A small day of study that you can try: a question, a card, and the stamp for doing both. */
function TryIt({ course }: { course: Course }) {
  const { exercise, card } = SAMPLES[course.code];
  const [hasAnswered, setHasAnswered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const isDone = hasAnswered && isOpen;

  return (
    <section aria-labelledby="try" className="landing-try">
      <h2 id="try">Try a small day of study</h2>
      <div className="landing-part">
        <div>
          <h3>Do a lesson</h3>
          <p>One idea, an example, and a few questions. A mistake shows you the answer and the reason.</p>
        </div>
        <TryExercise exercise={exercise} onRight={() => setHasAnswered(true)} />
      </div>
      <div className="landing-part">
        <div>
          <h3>Turn a few cards</h3>
          <p>Say how well you knew each one. The ones you know come back later and later, and the ones you forgot come back tomorrow.</p>
        </div>
        <div className="try-card">
          <StudyCard card={card} isOpen={isOpen} />
          {!isOpen && <Button variant="outline" size="lg" onClick={() => setIsOpen(true)}>Show the answer</Button>}
        </div>
      </div>
      <div className="landing-part">
        <div>
          <h3>Get the stamp of the day</h3>
          <p role="status">{isDone ? 'There it is. Come back tomorrow for the next one.' : 'Answer the question and turn the card: the stamp of today is yours.'}</p>
        </div>
        <ul aria-label="The week" className="try-stamps">
          {stampsOf(course).map((art, i) => {
            const isInked = i < TODAY || (i === TODAY && isDone);
            return (
              <li key={WEEKDAYS[i]} className={i === TODAY ? 'is-today' : undefined}>
                <span className={i === TODAY && isDone ? 'try-stamp-new' : undefined}>
                  <Stamp kind={isInked ? 'studied' : 'next'} art={art} size={64} rotate={i % 2 ? 6 : -7} texture />
                </span>
                {WEEKDAYS[i].slice(0, 3)}
                <span className="sr-only">, {isInked ? 'done' : i === TODAY ? 'today' : 'still to come'}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Landing() {
  const course = useChosenCourse() ?? COURSES.ja;

  return (
    <div className="landing">
      <InkTexture />
      <header className="landing-header">
        <Logo width={168} />
        <Link href="/login" className="btn btn-outline btn-lg">Sign in</Link>
      </header>

      <main>
        <section className="landing-hero">
          <h1>Learn a language, one stop at a time</h1>
          <p>Short lessons, cards that come back before you forget them, and a stamp for every day you study. It’s free.</p>
          <div className="landing-start">
            <Segments label="The language to learn" options={COURSE_OPTIONS} value={course.code} onChange={chooseCourse} />
            <StartLink />
          </div>
        </section>
        <Scene course={course} stops={SAMPLES[course.code].stops} />

        <div className="landing-body">
          {/* A new course starts the example again */}
          <TryIt key={course.code} course={course} />

          <section aria-labelledby="courses" className="landing-courses">
            <h2 id="courses">Two lines, from the first stop</h2>
            <ul>
              {Object.values(COURSES).map(({ code, name, character }) => {
                const { levels, lessons, cards, about } = SAMPLES[code];
                return (
                  <li key={code}>
                    <span aria-hidden="true" className="landing-character">{character}</span>
                    <div>
                      <h3>{name}</h3>
                      <p>{about}</p>
                      <p><strong>{levels[0]} to {levels.at(-1)}:</strong> {lessons} lessons and {cards} flashcards.</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="landing-end">
            <Cat mood="wink" size={112} />
            <h2>Ready for the first stop?</h2>
            <StartLink />
          </section>
        </div>
      </main>

      <footer className="landing-footer">
        The moon in the night sky is a picture by NASA’s Scientific Visualization Studio.
      </footer>
    </div>
  );
}
