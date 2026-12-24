export interface Course {
  code: 'ja' | 'en';
  /** Stands for the course where a flag would say too much: English is not one country. */
  character: string;
  /** The place on the dashboard, and what travels through it. */
  place: 'japan' | 'sydney';
  vehicle: 'train' | 'ferry';
  levelTitle: (levelCode: string) => string;
}

const COURSES: Record<Course['code'], Course> = {
  ja: { code: 'ja', character: 'あ', place: 'japan', vehicle: 'train', levelTitle: level => `JLPT ${level}` },
  en: { code: 'en', character: 'A', place: 'sydney', vehicle: 'ferry', levelTitle: level => `English ${level}` },
};

export function courseCharacter(languageCode: string): string {
  return languageCode in COURSES ? COURSES[languageCode as Course['code']].character : languageCode.toUpperCase();
}

const LANGUAGE_KEY = 'kuraflow_learning_language';

/** The language chosen in the settings. It is saved as a name, like "English (CEFR)". */
export function chosenCourse(): Course {
  const saved = typeof window === 'undefined' ? null : localStorage.getItem(LANGUAGE_KEY);
  return saved?.toLowerCase().includes('english') ? COURSES.en : COURSES.ja;
}
