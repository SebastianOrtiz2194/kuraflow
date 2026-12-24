import { QueryClient } from '@tanstack/react-query';
import { getCourse, getSrsDueCards, getUserInfo, getUserProfile, getUserProgressList } from './api';

const HOUR = 60 * 60 * 1000;

/**
 * What the pages asked for already. Two parts of a page that need the same thing at once share one request, and
 * a page that you come back to shows what it had, while it looks for news.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    // Pages have their own button to try again, and a study session must not change while you are in it.
    // Also without a connection: the service worker may have the answer, and if not, the page says so.
    queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, networkMode: 'always' },
  },
});

/** The lessons of a course change with a new version of the app, not while you use it. */
export const fetchCourse = (code: string) =>
  queryClient.fetchQuery({ queryKey: ['course', code], queryFn: () => getCourse(code), staleTime: HOUR, gcTime: HOUR });

export const fetchProgress = () => queryClient.fetchQuery({ queryKey: ['progress'], queryFn: getUserProgressList });
export const fetchAccount = () => queryClient.fetchQuery({ queryKey: ['account'], queryFn: getUserInfo });
export const fetchProfile = () => queryClient.fetchQuery({ queryKey: ['profile'], queryFn: getUserProfile });
export const fetchDueCards = () => queryClient.fetchQuery({ queryKey: ['due cards'], queryFn: getSrsDueCards });
