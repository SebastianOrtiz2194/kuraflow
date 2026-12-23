'use client';

import React from 'react';
import { NextLesson } from '@/components/dashboard/NextLesson';
import { PhoneLessons } from '@/components/dashboard/PhoneLessons';
import { ReviewDeck } from '@/components/dashboard/ReviewDeck';
import { TodayGoal } from '@/components/dashboard/TodayGoal';
import { WeekRanking } from '@/components/dashboard/WeekRanking';
import { MainLayout } from '@/components/layout/MainLayout';
import { PhoneRoute } from '@/components/route/PhoneRoute';
import { WideRoute } from '@/components/route/WideRoute';
import { WeekStamps } from '@/components/stamps/WeekStamps';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { useUser } from '@/context/UserContext';
import { useStudyData } from '@/lib/useStudyData';
import { useIsPhone } from '@/lib/useMediaQuery';
import '../skeleton.css';
import './dashboard.css';

function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { displayName, currentStreak } = useUser();
  const { data, failed, retry } = useStudyData();
  const isPhone = useIsPhone();

  if (failed) {
    return (
      <MainLayout>
        <Message mood="oops" title="Your lessons didn’t load" text="Check your connection and try again.">
          <Button size="lg" onClick={retry}>Try again</Button>
        </Message>
      </MainLayout>
    );
  }

  if (!data) {
    return (
      <MainLayout>
        <div className="dashboard" aria-busy="true">
          <h1 className="sr-only">Dashboard</h1>
          <p role="status" className="sr-only">Loading your lessons</p>
          <div className="dashboard-top">
            <div className="skeleton dashboard-skeleton-title" />
            <div className="skeleton dashboard-skeleton-week" />
          </div>
          <div className="skeleton dashboard-skeleton-main" />
          <div className="skeleton dashboard-skeleton-main" />
        </div>
      </MainLayout>
    );
  }

  const { course, progress, activity, ranking } = data;
  const now = new Date();
  const hello = `${greeting(now.getHours())}, ${displayName.split(' ')[0]}`;
  const week = <WeekStamps course={course} activity={activity} streak={currentStreak} />;
  const cards = (
    <div className="dashboard-pair">
      <TodayGoal activity={activity} progress={progress?.progress ?? []} />
      <WeekRanking ranking={ranking} />
    </div>
  );

  if (!progress) {
    return (
      <MainLayout>
        <Message mood="asleep" title={hello} text="There are no lessons here yet. Come back soon." />
      </MainLayout>
    );
  }

  if (isPhone) {
    return (
      <MainLayout>
        <div className="dashboard">
          <PhoneRoute course={course} title={<h1>{hello}</h1>}>
            {week}
            <PhoneLessons course={course} progress={progress} />
          </PhoneRoute>
          <ReviewDeck layout="compact" />
          {cards}
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="dashboard">
        <header className="dashboard-top">
          <div>
            <p className="dashboard-date">
              {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')}
            </p>
            <h1>{hello}</h1>
          </div>
          {week}
        </header>
        <div className="dashboard-main">
          <NextLesson course={course} progress={progress} />
          <ReviewDeck />
        </div>
        <WideRoute course={course} progress={progress} />
        {cards}
      </div>
    </MainLayout>
  );
}
