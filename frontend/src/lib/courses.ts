import { readPreference, savePreference } from './preferences';

export interface Course {
  code: 'ja' | 'en';
  name: string;
  /** Stands for the course where a flag would say too much: English is not one country. */
  character: string;
  /** The place on the dashboard, and what travels through it. */
  place: 'japan' | 'sydney';
  vehicle: 'train' | 'ferry';
  levelTitle: (levelCode: string) => string;
}

export const COURSES: Record<Course['code'], Course> = {
  ja: { code: 'ja', name: 'Japanese', character: 'あ', place: 'japan', vehicle: 'train', levelTitle: level => `JLPT ${level}` },
  en: { code: 'en', name: 'English', character: 'A', place: 'sydney', vehicle: 'ferry', levelTitle: level => `English ${level}` },
};

export function courseCharacter(languageCode: string): string {
  return languageCode in COURSES ? COURSES[languageCode as Course['code']].character : languageCode.toUpperCase();
}

/** Lessons don't say their language, but only the Japanese ones have a Japanese sign. */
export function courseOfSign(sign: string): Course['code'] {
  return /[\u3040-\u30ff\u4e00-\u9fff]/.test(sign) ? 'ja' : 'en';
}

/** The course chosen in the settings. It is saved as a name; older ones have the levels too, like "English (CEFR)". */
export function chosenCourse(): Course {
  return readPreference('course')?.toLowerCase().includes('english') ? COURSES.en : COURSES.ja;
}

export function chooseCourse(code: Course['code']) {
  savePreference('course', COURSES[code].name);
}
