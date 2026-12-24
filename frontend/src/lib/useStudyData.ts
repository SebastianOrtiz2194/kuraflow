import { useUser } from '@/context/UserContext';
import { getActivityDays, getLeaderboard } from './api';
import { loadCourseProgress } from './courseProgress';
import { chosenCourse } from './courses';
import { useLoad } from './useLoad';

/** Everything the dashboard shows. The lessons must load; without the rest, the page still helps. */
export function useStudyData() {
  const { refreshUser } = useUser();
  return useLoad('dashboard', async () => {
    const course = chosenCourse();
    refreshUser();
    const [progress, activity, ranking] = await Promise.all([
      loadCourseProgress(course.code),
      getActivityDays(30).catch(() => []),
      getLeaderboard('weekly').catch(() => null),
    ]);
    return { course, progress, activity, ranking };
  });
}
