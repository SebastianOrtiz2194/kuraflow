import { getLanguages, getLessons, getLevels, getModules, getUserProgressList, type UserProgressItem } from './api';
import type { LessonResponse, LevelResponse, ModuleResponse } from './types';

export interface ModuleWithLessons extends ModuleResponse {
  lessons: LessonResponse[];
}

export interface CourseProgress {
  level: LevelResponse;
  modules: ModuleWithLessons[];
  lessons: LessonResponse[];
  done: Set<string>;
  /** The first lesson that is not done, or null when the whole level is. */
  next: LessonResponse | null;
  progress: UserProgressItem[];
}

const bySortOrder = (a: { sortOrder: number }, b: { sortOrder: number }) => a.sortOrder - b.sortOrder;

async function loadModules(level: LevelResponse): Promise<ModuleWithLessons[]> {
  const modules = (await getModules(level.id)).sort(bySortOrder);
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

  for (const level of (await getLevels(language.id)).sort(bySortOrder)) {
    const modules = await loadModules(level);
    const lessons = modules.flatMap(item => item.lessons);
    if (lessons.length === 0) continue;

    const next = lessons.find(lesson => !done.has(lesson.id)) ?? null;
    current = { level, modules, lessons, done, next, progress };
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
