import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { loadCourseProgress } from './courseProgress';
import { COURSES, type Course } from './courses';
import { useChosenCourse } from './useChosenCourse';
import { useLoad } from './useLoad';

/**
 * The course and the level on the screen. They are in the address, so they are still there when you come back
 * from a lesson. Without them, it is the course from the settings and the level that you are in.
 */
export function useLevelPicker() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const chosen = useChosenCourse();

  const code = params.get('course');
  const course = code === 'ja' || code === 'en' ? COURSES[code] : chosen;
  const { data: progress, failed, retry } = useLoad(course?.code ?? null, () => loadCourseProgress(course!.code));
  const levelId = params.get('level') ?? progress?.level.id ?? null;

  const show = (next: Course, level?: string) => {
    const query = new URLSearchParams({ course: next.code, ...(level && { level }) });
    router.replace(`${pathname}?${query}`, { scroll: false });
  };

  return { course, progress, levelId, failed, retry, show };
}
