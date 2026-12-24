'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MainLayout } from '@/components/layout/MainLayout';
import { Avatar } from '@/components/people/Avatar';
import { FindPeople } from '@/components/people/FindPeople';
import { FollowButton } from '@/components/people/FollowButton';
import { useFollowing, type Following } from '@/components/people/useFollowing';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { useUser } from '@/context/UserContext';
import { getLeaderboard } from '@/lib/api';
import type { LeaderboardEntry } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import '../skeleton.css';
import './leaderboard.css';

const BOARDS = [
  { id: 'weekly', label: 'This week', note: 'XP from this week. It starts again every Monday.' },
  { id: 'alltime', label: 'All time', note: 'All the XP since the first lesson.' },
  { id: 'friends', label: 'Friends', note: 'You and the people that you follow, with the XP of this week.' },
] as const;

interface EntryProps {
  entry: LeaderboardEntry;
  isYou: boolean;
  following: Following;
}

const xp = (score: number) => `${score.toLocaleString('en')} XP`;

function PodiumPlace({ entry, isYou, following }: EntryProps) {
  return (
    <li className={`podium-place is-${entry.rank} ${isYou ? 'is-you' : ''}`} value={entry.rank}>
      <Avatar name={entry.displayName} size={entry.rank === 1 ? 84 : 66} />
      <strong>{isYou ? 'You' : entry.displayName}</strong>
      <span>{xp(entry.score)}</span>
      <div className="podium-step">
        <span className="podium-rank"><span className="sr-only">Place </span>{entry.rank}</span>
        {!isYou && <FollowButton id={entry.userId} name={entry.displayName} following={following} />}
      </div>
    </li>
  );
}

function BoardRow({ entry, isYou, following }: EntryProps) {
  return (
    <li className={`board-row ${isYou ? 'is-you' : ''}`} value={entry.rank}>
      <span className="board-rank">{entry.rank}</span>
      <Avatar name={entry.displayName} />
      <span className="board-name">{isYou ? 'You' : entry.displayName}</span>
      <span className="board-xp">{xp(entry.score)}</span>
      {!isYou && <FollowButton id={entry.userId} name={entry.displayName} following={following} />}
    </li>
  );
}

export default function LeaderboardPage() {
  const { user } = useUser();
  const [boardId, setBoardId] = useState<(typeof BOARDS)[number]['id']>('weekly');
  const [changes, setChanges] = useState(0);
  const following = useFollowing(() => setChanges(count => count + 1));

  const board = BOARDS.find(item => item.id === boardId)!;
  const isFriends = boardId === 'friends';
  // Following somebody changes only the board of friends.
  const { data, failed, retry } = useLoad(isFriends ? `friends ${changes}` : boardId, () => getLeaderboard(boardId));

  const entries = data?.entries ?? [];
  const you = data?.currentUser;
  const props = (entry: LeaderboardEntry) => ({ entry, following, isYou: entry.userId === (you?.userId ?? user?.id) });
  // With fewer people, a podium looks empty.
  const podium = entries.length >= 3 ? entries.slice(0, 3) : [];
  const rows = entries.slice(podium.length);
  const isAlone = isFriends && entries.length <= 1;

  return (
    <MainLayout>
      <div className="leaderboard">
        <div>
          <h1>Leaderboard</h1>
          <p className="leaderboard-note">{board.note}</p>
        </div>
        <div role="group" aria-label="Board" className="boards">
          {BOARDS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={id === boardId} onClick={() => setBoardId(id)}>{label}</button>
          ))}
        </div>

        {isFriends && <FindPeople following={following} />}

        {failed && (
          <Message small mood="oops" title="The leaderboard didn’t load" text="Check your connection and try again.">
            <Button size="lg" onClick={retry}>Try again</Button>
          </Message>
        )}
        {!failed && !data && (
          <div role="status" className="skeleton leaderboard-skeleton"><span className="sr-only">Loading the leaderboard</span></div>
        )}
        {data && isAlone && (
          <Message small mood="wink" title="Learn with friends" text="Look for somebody by name and follow them. You will see each other’s week here." />
        )}
        {data && !isFriends && entries.length === 0 && (
          <Message small mood="asleep" title="Nobody is here yet" text="Finish a lesson and you are the first one.">
            <Link href="/lessons" className="btn btn-primary btn-lg">See the lessons</Link>
          </Message>
        )}

        {podium.length > 0 && (
          <ol aria-label="First three" className="podium">
            {podium.map(entry => <PodiumPlace key={entry.userId} {...props(entry)} />)}
          </ol>
        )}
        {rows.length > 0 && !isAlone && (
          <ol aria-label={podium.length > 0 ? 'Everybody else' : board.label} className="board">
            {rows.map(entry => <BoardRow key={entry.userId} {...props(entry)} />)}
          </ol>
        )}
        {you && you.rank > entries.length && (
          <ol aria-label="Your place" className="board">
            <BoardRow {...props(you)} />
          </ol>
        )}
      </div>
    </MainLayout>
  );
}
