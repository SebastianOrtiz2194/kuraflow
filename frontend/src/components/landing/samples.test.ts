import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COURSES } from '../../lib/courses';
import { SAMPLES } from './samples';

interface SeedLesson { sign: string; shortTitle: string }
interface SeedLevel {
  languageCode: string;
  levelCode: string;
  modules: { lessons: SeedLesson[]; flashcardDecks: { flashcards: unknown[] }[] }[];
}

const seeds = join(__dirname, '../../../../services/content-service/src/main/resources/seed-data');
const levels = readdirSync(seeds).filter(name => name.endsWith('.json'))
  .map(name => JSON.parse(readFileSync(join(seeds, name), 'utf8')) as SeedLevel);

describe.each(Object.values(COURSES))('the $name sample', ({ code }) => {
  const course = levels.filter(level => level.languageCode === code);
  const sample = SAMPLES[code];

  it('says how much the course really has', () => {
    const modules = course.flatMap(level => level.modules);
    expect([...sample.levels].sort()).toEqual(course.map(level => level.levelCode).sort());
    expect(sample.lessons).toBe(modules.flatMap(item => item.lessons).length);
    expect(sample.cards).toBe(modules.flatMap(item => item.flashcardDecks.flatMap(deck => deck.flashcards)).length);
  });

  it('shows the first lessons of the first level', () => {
    const first = course.find(level => level.levelCode === sample.levels[0])!;
    const lessons = first.modules.flatMap(item => item.lessons).slice(0, sample.stops.length);
    expect(sample.stops).toEqual(lessons.map(({ sign, shortTitle }) => [sign, shortTitle]));
  });
});
