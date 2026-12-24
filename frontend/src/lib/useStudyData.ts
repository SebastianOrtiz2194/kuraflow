import { useUser } from '@/context/UserContext';
import { getActivityDays, getDailyQuests, getLeaderboard } from './api';
import { loadCourseProgress } from './courseProgress';
import { chosenCourse } from './courses';
import { useChosenCourse } from './useChosenCourse';
import { useLoad } from './useLoad';

/** Everything the dashboard shows. The lessons must load; without the rest, the page still helps. */
export function useStudyData() {
  const { refreshUser } = useUser();
  // Signing in can bring another course from the account.
  const code = useChosenCourse()?.code;
  return useLoad(code ? `dashboard-${code}` : null, async () => {
    const course = chosenCourse();
    refreshUser();
    const [progress, activity, ranking, quests] = await Promise.all([
      loadCourseProgress(course.code),
      getActivityDays(30).catch(() => []),
      getLeaderboard('weekly').catch(() => null),
      getDailyQuests().catch(() => []),
    ]);
    return { course, progress, activity, ranking, quests };
  });
}
