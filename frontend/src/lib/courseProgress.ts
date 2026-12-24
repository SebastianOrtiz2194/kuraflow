import { fetchCourse, fetchProgress } from './queries';
import type { FlashcardDeckResponse, LessonResponse, LevelResponse, ModuleResponse, UserProgressItem } from './types';

export interface ModuleWithLessons extends ModuleResponse {
  lessons: LessonResponse[];
  decks: FlashcardDeckResponse[];
}

export interface LevelWithModules extends LevelResponse {
  modules: ModuleWithLessons[];
}

export interface CourseProgress {
  /** All the levels of the course, and the one that the learner is in. */
  levels: LevelWithModules[];
  level: LevelWithModules;
  modules: ModuleWithLessons[];
  lessons: LessonResponse[];
  done: Set<string>;
  /** The lessons that are done, in this level and in the ones before. */
  finished: LessonResponse[];
  /** The first lesson that is not done, or null when the whole level is. */
  next: LessonResponse | null;
  progress: UserProgressItem[];
}

export async function loadLevels(languageCode: string): Promise<LevelWithModules[]> {
  const { levels } = await fetchCourse(languageCode);
  return levels.map(({ level, modules }) => ({
    ...level,
    modules: modules.map(({ module, lessons, decks }) => ({ ...module, lessons, decks })),
  }));
}

/** The level that the learner is in: the first one with something left to do. */
export async function loadCourseProgress(languageCode: string): Promise<CourseProgress | null> {
  const [levels, progress] = await Promise.all([loadLevels(languageCode), fetchProgress()]);
  const done = new Set(progress.filter(item => item.status === 'COMPLETED').map(item => item.lessonId));
  const finished: LessonResponse[] = [];
  let current: CourseProgress | null = null;

  for (const level of levels) {
    const { modules } = level;
    const lessons = modules.flatMap(item => item.lessons);
    if (lessons.length === 0) continue;

    finished.push(...lessons.filter(lesson => done.has(lesson.id)));
    const next = lessons.find(lesson => !done.has(lesson.id)) ?? null;
    current = { levels, level, modules, lessons, done, finished, next, progress };
    if (next) break;
  }
  return current;
}

/** Falls back to the title when the lesson has no short name or sign yet. */
export function shortTitleOf(lesson: Pick<LessonResponse, 'title' | 'shortTitle'>): string {
  return lesson.shortTitle || lesson.title;
}

export function signOf(lesson: Pick<LessonResponse, 'title' | 'sign'>): string {
  return lesson.sign || lesson.title.slice(0, 1);
}
