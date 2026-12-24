import { getFlashcardDecks, getLanguages, getLessons, getLevels, getModules, getUserProgressList, type UserProgressItem } from './api';
import type { FlashcardDeckResponse, LessonResponse, LevelResponse, ModuleResponse } from './types';

export interface ModuleWithLessons extends ModuleResponse {
  lessons: LessonResponse[];
}

export interface CourseProgress {
  /** All the levels of the course, and the one that the learner is in. */
  levels: LevelResponse[];
  level: LevelResponse;
  modules: ModuleWithLessons[];
  lessons: LessonResponse[];
  done: Set<string>;
  /** The lessons that are done, in this level and in the ones before. */
  finished: LessonResponse[];
  /** The first lesson that is not done, or null when the whole level is. */
  next: LessonResponse | null;
  progress: UserProgressItem[];
}

const bySortOrder = (a: { sortOrder: number }, b: { sortOrder: number }) => a.sortOrder - b.sortOrder;

export async function loadLessons(levelId: string): Promise<ModuleWithLessons[]> {
  const modules = (await getModules(levelId)).sort(bySortOrder);
  return Promise.all(
    modules.map(async item => ({ ...item, lessons: (await getLessons(item.id)).sort(bySortOrder) }))
  );
}

/** The level that the learner is in: the first one with something left to do. */
export async function loadCourseProgress(languageCode: string): Promise<CourseProgress | null> {
  const [languages, progress] = await Promise.all([getLanguages(), getUserProgressList()]);
  const language = languages.find(item => item.code === languageCode) ?? languages[0];
  if (!language) return null;

  const done = new Set(progress.filter(item => item.status === 'COMPLETED').map(item => item.lessonId));
  let current: CourseProgress | null = null;
  const finished: LessonResponse[] = [];

  const levels = (await getLevels(language.id)).sort(bySortOrder);
  for (const level of levels) {
    const modules = await loadLessons(level.id);
    const lessons = modules.flatMap(item => item.lessons);
    if (lessons.length === 0) continue;

    finished.push(...lessons.filter(lesson => done.has(lesson.id)));
    const next = lessons.find(lesson => !done.has(lesson.id)) ?? null;
    current = { levels, level, modules, lessons, done, finished, next, progress };
    if (next) break;
  }
  return current;
}

export interface ModuleWithDecks extends ModuleResponse {
  decks: FlashcardDeckResponse[];
}

export async function loadDecks(levelId: string): Promise<ModuleWithDecks[]> {
  const modules = (await getModules(levelId)).sort(bySortOrder);
  const withDecks = await Promise.all(modules.map(async item => ({ ...item, decks: await getFlashcardDecks(item.id) })));
  return withDecks.filter(item => item.decks.length > 0);
}

/** Falls back to the title when the lesson has no short name or sign yet. */
export function shortTitleOf(lesson: Pick<LessonResponse, 'title' | 'shortTitle'>): string {
  return lesson.shortTitle || lesson.title;
}

export function signOf(lesson: Pick<LessonResponse, 'title' | 'sign'>): string {
  return lesson.sign || lesson.title.slice(0, 1);
}
