import React from 'react';
import Link from 'next/link';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { UserProgressItem } from '@/lib/api';
import { todayOf, type ActivityDay } from '@/lib/studyDays';

const GOAL_KEY = 'kuraflow_daily_xp_goal';

function dailyGoal(): number {
  const saved = Number(localStorage.getItem(GOAL_KEY));
  return saved > 0 ? saved : 50;
}

export function TodayGoal({ activity, progress }: { activity: ActivityDay[]; progress: UserProgressItem[] }) {
  const today = todayOf(activity);
  const goal = dailyGoal();
  const earned = activity.at(-1)?.xp ?? 0;
  const lessons = progress.filter(item => item.completedAt?.startsWith(today)).length;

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
