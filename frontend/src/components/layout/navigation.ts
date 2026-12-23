import type { IconName } from '@/components/brand/Icon';

export interface Destination {
  label: string;
  href: string;
  /** The dashboard has no icon: its place is the cat. */
  icon: IconName | 'cat';
  /** Other pages that belong to this one. */
  children?: string[];
}

const dashboard: Destination = { label: 'Dashboard', href: '/dashboard', icon: 'cat', children: ['/streak'] };
const lessons: Destination = { label: 'Lessons', href: '/lessons', icon: 'lessons', children: ['/lesson/', '/level/'] };
const flashcards: Destination = { label: 'Flashcards', href: '/flashcards', icon: 'flashcards', children: ['/flashcards/'] };
const leaderboard: Destination = { label: 'Leaderboard', href: '/leaderboard', icon: 'leaderboard' };
const profile: Destination = { label: 'Profile', href: '/profile', icon: 'profile' };
const settings: Destination = { label: 'Settings', href: '/settings', icon: 'settings' };

export const sideMenu = [dashboard, lessons, flashcards, leaderboard, profile, settings];
export const phoneBar = [lessons, flashcards, dashboard, leaderboard, profile];

export function isCurrent(pathname: string, { href, children = [] }: Destination): boolean {
  return pathname === href || children.some(start => pathname.startsWith(start));
}
