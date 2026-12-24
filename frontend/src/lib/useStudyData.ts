import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@/context/UserContext';
import { getActivityDays, getLeaderboard } from './api';
import { loadCourseProgress, type CourseProgress } from './courseProgress';
import { chosenCourse, type Course } from './courses';
import type { ActivityDay } from './studyDays';
import type { LeaderboardResponse } from './types';

export interface StudyData {
  course: Course;
  progress: CourseProgress | null;
  activity: ActivityDay[];
  ranking: LeaderboardResponse | null;
}

/** Everything the dashboard shows. The lessons must load; without the rest, the page still helps. */
export function useStudyData() {
  const { refreshUser } = useUser();
  const [data, setData] = useState<StudyData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    const course = chosenCourse();
    refreshUser();
    Promise.all([
      loadCourseProgress(course.code),
      getActivityDays(30).catch(() => []),
      getLeaderboard('weekly').catch(() => null),
    ])
      .then(([progress, activity, ranking]) => {
        if (isCurrent) setData({ course, progress, activity, ranking });
      })
      .catch(error => {
        console.error('The dashboard could not load:', error);
        if (isCurrent) setFailed(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [attempt, refreshUser]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt(count => count + 1);
  }, []);

  return { data, failed, retry };
}
