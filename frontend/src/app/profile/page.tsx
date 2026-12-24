'use client';

import React from 'react';
import Link from 'next/link';
import { BadgeSeal } from '@/components/badges/BadgeSeal';
import { Icon } from '@/components/brand/Icon';
import { MainLayout } from '@/components/layout/MainLayout';
import { NotificationsButton } from '@/components/layout/Notifications';
import { Avatar } from '@/components/people/Avatar';
import { CardsKnown } from '@/components/stats/CardsKnown';
import { YearOfStudy } from '@/components/stats/YearOfStudy';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { getActivityDays, getActivityHistory, getReviewStats, getUserInfo, getUserProfile } from '@/lib/api';
import { dayName, groupHistory } from '@/lib/history';
import { useLoad } from '@/lib/useLoad';
import '../skeleton.css';
import './profile.css';

const longDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export default function ProfilePage() {
  const { data, failed, retry } = useLoad('profile', async () => {
    const [profile, user, history, activity, stats] = await Promise.all([
      getUserProfile(),
      getUserInfo(),
      getActivityHistory(),
      getActivityDays(365).catch(() => null),
      getReviewStats().catch(() => null),
    ]);
    return { profile, user, history: groupHistory(history), activity, stats };
  });

  const settings = (
    <div className="phone-only profile-buttons">
      <NotificationsButton className="round-button"><span className="sr-only">Notifications</span></NotificationsButton>
      <Link href="/settings" className="round-button">
        <Icon name="settings" />
        <span className="sr-only">Settings</span>
      </Link>
    </div>
  );

  if (failed) {
    return (
      <MainLayout>
        <Message mood="oops" title="Your profile didn’t load" text="Check your connection and try again.">
          <Button size="lg" onClick={retry}>Try again</Button>
        </Message>
      </MainLayout>
    );
  }

  if (!data) {
    return (
      <MainLayout>
        <div className="profile">
          <div className="page-title-row"><h1>Profile</h1>{settings}</div>
          <div role="status" className="skeleton profile-skeleton"><span className="sr-only">Loading your profile</span></div>
        </div>
      </MainLayout>
    );
  }

  const { profile, user, history, activity, stats } = data;
  const name = user.displayName || profile.displayName || 'Learner';
  const numbers = [
    { value: profile.currentStreak, label: 'day streak', href: '/streak' },
    { value: profile.totalXp.toLocaleString('en'), label: 'XP in total' },
    { value: profile.totalLessonsCompleted, label: profile.totalLessonsCompleted === 1 ? 'lesson done' : 'lessons done', href: '/lessons' },
    { value: profile.weeklyRank ? `#${profile.weeklyRank}` : 'None', label: 'place this week', href: '/leaderboard' },
  ];

  return (
    <MainLayout>
      <div className="profile">
        <div className="page-title-row"><h1>Profile</h1>{settings}</div>

        <section aria-label="You" className="profile-card">
          <div className="profile-person">
            <Avatar name={name} size={92} />
            <div>
              <h2>{name}</h2>
              <p>Learning since {longDate(user.createdAt)}</p>
              <p>{user.followersCount ?? 0} {user.followersCount === 1 ? 'follower' : 'followers'}, {user.followingCount ?? 0} following</p>
            </div>
          </div>
          <ul aria-label="Your numbers" className="profile-numbers">
            {numbers.map(({ value, label, href }) => {
              const content = <><strong>{value}</strong> <span>{label}</span></>;
              return <li key={label}>{href ? <Link href={href}>{content}</Link> : <div>{content}</div>}</li>;
            })}
          </ul>
        </section>

        {activity && <YearOfStudy activity={activity} />}
        {stats && <CardsKnown stats={stats} />}

        <section>
          <h2>Badges</h2>
          {profile.badges.length === 0 ? (
            <Message small mood="thinking" title="No badges yet" text="Finish your first lesson to get one." />
          ) : (
            <ul className="badge-list">
              {profile.badges.map(badge => (
                <li key={badge.badgeId}>
                  <BadgeSeal code={badge.code} category={badge.category} />
                  <strong>{badge.name}</strong>
                  <span>{badge.description}</span>
                  <span className="badge-date">{longDate(badge.earnedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2>What you did</h2>
          {history.length === 0 ? (
            <Message small mood="asleep" title="Nothing yet" text="Your lessons and reviews will be here." />
          ) : (
            history.map(({ date, entries }) => (
              <div key={date.toDateString()} className="history-day">
                <h3>{dayName(date, new Date())}</h3>
                <ul>
                  {entries.map(({ text, xp }) => (
                    <li key={text}>
                      <span>{text}</span>
                      <span className="history-xp">{xp} XP</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>
      </div>
    </MainLayout>
  );
}
