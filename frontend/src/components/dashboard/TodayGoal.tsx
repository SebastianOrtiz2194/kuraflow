import React from 'react';
import Link from 'next/link';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { UserProgressItem } from '@/lib/types';
import { dailyGoal, DEFAULT_GOAL } from '@/lib/preferences';
import { localDay, todayOf, type ActivityDay } from '@/lib/studyDays';
import { usePreference } from '@/lib/usePreference';

export function TodayGoal({ activity, progress }: { activity: ActivityDay[]; progress: UserProgressItem[] }) {
  const today = todayOf(activity);
  const goal = usePreference(dailyGoal) ?? DEFAULT_GOAL;
  const earned = activity.at(-1)?.xp ?? 0;
  const lessons = progress.filter(item => item.completedAt && localDay(new Date(item.completedAt)) === today).length;

  const rows = [
    { label: `Earn ${goal} XP`, value: earned, target: goal },
    { label: 'Finish 1 lesson', value: lessons, target: 1 },
  ];
  return (
    <section className="dashboard-card">
      <h2>Today’s goal</h2>
      <ul className="goal-list">
        {rows.map(({ label, value, target }) => (
          <li key={label}>
            <div className="goal-row">
              <span>{label}</span>
              <span className="goal-count">{value >= target ? 'Done' : `${value} of ${target}`}</span>
            </div>
            <ProgressBar value={Math.min((value / target) * 100, 100)} />
          </li>
        ))}
      </ul>
      <Link href="/settings" className="dashboard-card-link">Change the goal</Link>
    </section>
  );
}
