'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { Cat } from '@/components/brand/Cat';
import { MainLayout } from '@/components/layout/MainLayout';
import { BuyFreeze } from '@/components/stamps/BuyFreeze';
import { MonthStamps } from '@/components/stamps/MonthStamps';
import { InkTexture } from '@/components/stamps/Stamp';
import { TodayPage } from '@/components/stamps/TodayPage';
import { streakTitle } from '@/components/stamps/WeekStamps';
import { useUser } from '@/context/UserContext';
import { getActivityDays } from '@/lib/api';
import { chosenCourse } from '@/lib/courses';
import { studyDays, todayOf } from '@/lib/studyDays';
import { useLoad } from '@/lib/useLoad';
import '../skeleton.css';
import './streak.css';

export default function StreakPage() {
  const { currentStreak, profile, refreshUser } = useUser();
  const { data, failed } = useLoad('streak', async () => {
    refreshUser();
    return { course: chosenCourse(), activity: await getActivityDays(365) };
  });

  const freezes = profile?.streakFreezes ?? 0;
  const facts = [
    `Longest streak: ${profile?.longestStreak ?? 0} ${profile?.longestStreak === 1 ? 'day' : 'days'}`,
    ...(freezes > 0 ? [`${freezes} ${freezes === 1 ? 'freeze' : 'freezes'} left`] : []),
  ];

  return (
    <MainLayout>
      <div className="streak-page">
        <InkTexture />
        <header className="streak-header">
          <Link href="/dashboard" className="streak-back" aria-label="Back to the dashboard">
            <ChevronLeft size={26} aria-hidden="true" />
          </Link>
          <h1>{streakTitle(currentStreak)}</h1>
          <div className="streak-facts">
            <p>{facts.join('. ')}.</p>
            {profile && <BuyFreeze profile={profile} onBought={refreshUser} />}
          </div>
        </header>

        {failed && (
          <div className="streak-message">
            <Cat mood="oops" size={96} />
            <p>Your stamps didn’t load. Check your connection and open this page again.</p>
          </div>
        )}
        {!failed && !data && <div role="status" className="skeleton streak-skeleton"><span className="sr-only">Loading your stamps</span></div>}
        {data && (
          <div className="streak-columns">
            <TodayPage
              course={data.course}
              streak={currentStreak}
              today={studyDays([todayOf(data.activity)], data.activity, currentStreak)[0]}
            />
            <MonthStamps course={data.course} activity={data.activity} streak={currentStreak} />
          </div>
        )}
      </div>
    </MainLayout>
  );
}
