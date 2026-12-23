import React from 'react';
import Link from 'next/link';
import type { LeaderboardResponse } from '@/lib/types';

/** The first five of the week. If you are further down, you take the last row. */
function visibleRows({ entries, currentUser }: LeaderboardResponse) {
  const top = entries.slice(0, 5);
  if (!currentUser || top.some(entry => entry.userId === currentUser.userId)) return top;
  return [...top.slice(0, 4), currentUser];
}

export function WeekRanking({ ranking }: { ranking: LeaderboardResponse | null }) {
  const rows = ranking ? visibleRows(ranking) : [];
  return (
    <section className="dashboard-card">
      <h2>This week’s leaderboard</h2>
      {rows.length === 0 ? (
        <p className="dashboard-card-empty">Nobody has XP this week yet. One lesson puts you on top.</p>
      ) : (
        <ol className="ranking-list">
          {rows.map(entry => {
            const isYou = entry.userId === ranking?.currentUser?.userId;
            return (
              <li key={entry.userId} className={isYou ? 'is-you' : undefined} value={entry.rank}>
                <span className="ranking-place">{entry.rank}</span>
                <span className="ranking-name">{isYou ? 'You' : entry.displayName}</span>
                <span>{entry.score.toLocaleString('en')} XP</span>
              </li>
            );
          })}
        </ol>
      )}
      <Link href="/leaderboard" className="dashboard-card-link">See the leaderboard</Link>
    </section>
  );
}
