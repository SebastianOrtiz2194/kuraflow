import createClient from 'openapi-fetch';
import type { paths as ContentPaths } from './apiTypes/content';
import type { paths as GamificationPaths } from './apiTypes/gamification';
import type { paths as ProgressPaths } from './apiTypes/progress';
import type { paths as UserPaths } from './apiTypes/user';
import { API_BASE_URL, apiFetch } from './session';
import type { AccountSettings, ExerciseContent, FlashcardResponse, LessonDetailResponse, UserInfo } from './types';

/** Addresses, parameters and answers come from the services: see scripts/update-api.sh. */
const api = createClient<ContentPaths & GamificationPaths & ProgressPaths & UserPaths>({
  baseUrl: API_BASE_URL.replace(/\/api$/, ''),
  fetch: apiFetch,
  querySerializer: { array: { style: 'form', explode: false } },
});

/** The data of an answer. Without an answer it fails, and says what was asked. */
async function ask<Data>(what: string, answer: Promise<{ data?: Data; response: Response }>): Promise<Data> {
  const { data, response } = await answer;
  if (!response.ok) throw new Error(`${what} failed with ${response.status}`);
  return data as Data;
}

export const getCourse = (code: string) =>
  ask('Loading the course', api.GET('/api/content/courses/{code}', { params: { path: { code } } }));

/** The content of each step depends on its type, which the description of the API can't say. */
export const getLesson = async (id: string) =>
  (await ask('Loading the lesson', api.GET('/api/content/lessons/{id}', { params: { path: { id } } }))) as unknown as LessonDetailResponse;

export const getLessons = async (moduleId: string) =>
  (await ask('Loading the lessons', api.GET('/api/content/lessons', { params: { query: { moduleId, pageSize: 100 } } }))).content;

export const getFlashcards = async (deckId: string) =>
  (await ask('Loading the cards', api.GET('/api/content/flashcards', { params: { query: { deckId, pageSize: 100 } } }))).content as unknown as FlashcardResponse[];

export const getFlashcardsByIds = async (ids: string[]) =>
  (await ask('Loading the cards', api.GET('/api/content/flashcards/batch', { params: { query: { ids } } }))) as unknown as FlashcardResponse[];

/** Random exercises from these lessons, mixed with words of their decks. */
export const getPractice = async (lessonIds: string[], limit: number) =>
  (await ask('Loading the practice', api.GET('/api/content/practice', { params: { query: { lessonIds, limit } } }))) as unknown as ExerciseContent[];

export const getUserProgressList = () => ask('Loading your progress', api.GET('/api/progress'));

export const saveLessonProgress = (lessonId: string, body: { score: number; seconds: number }) =>
  ask('Saving the lesson', api.POST('/api/progress/lessons/{lessonId}', { params: { path: { lessonId } }, body }));

export const recordPractice = () => ask('Saving the practice', api.POST('/api/progress/practice'));

export const getSrsDueCards = () => ask('Loading the due cards', api.GET('/api/progress/srs/cards/due'));

export const getCardSchedules = (cardIds: string[]) =>
  ask('Loading the review dates', api.GET('/api/progress/srs/schedule', { params: { query: { cardIds } } }));

export const getReviewStats = () => ask('Loading the review stats', api.GET('/api/progress/srs/stats'));

export const reviewSrsCard = (flashcardId: string, quality: number) =>
  ask('Saving the review', api.POST('/api/progress/srs/cards/{flashcardId}/review', { params: { path: { flashcardId } }, body: { quality } }));

export const getLeaderboard = (board: 'weekly' | 'alltime' | 'friends') => ask('Loading the leaderboard', api.GET(`/api/gamification/leaderboard/${board}`));

export const getUserProfile = () => ask('Loading the profile', api.GET('/api/gamification/profile/me'));

export const getActivityHistory = () => ask('Loading the history', api.GET('/api/gamification/profile/me/history'));

/** One entry for each of the last days, today included. */
export const getActivityDays = (days: number) =>
  ask('Loading the study days', api.GET('/api/gamification/profile/me/heatmap', { params: { query: { days } } }));

export const buyStreakFreeze = () => ask('Getting a freeze', api.POST('/api/gamification/streak/me/freeze'));

export const getDailyQuests = () => ask('Loading the quests', api.GET('/api/gamification/quests/daily'));

export const claimQuest = (questId: string) =>
  ask('Claiming the quest', api.POST('/api/gamification/quests/{questId}/claim', { params: { path: { questId } } }));

export const getUserInfo = async () => (await ask('Loading your account', api.GET('/api/users/me'))) as UserInfo;

/** So that days start and end at the midnight of the learner. */
export const saveTimezone = (timezone: string) => ask('Saving the time zone', api.PATCH('/api/users/me', { body: { timezone } }));

export const saveSettings = (body: AccountSettings) => ask('Saving the settings', api.PUT('/api/users/me/settings', { body }));

export const getNotifications = () => ask('Loading the notifications', api.GET('/api/users/notifications'));

export const markNotificationsRead = () => ask('Marking the notifications as read', api.POST('/api/users/notifications/read'));

export const subscribeBrowser = (body: { endpoint: string; p256dh: string; auth: string }) =>
  ask('Turning on notifications', api.POST('/api/users/notifications/subscribe', { body }));

export const unsubscribeBrowser = (endpoint: string) =>
  ask('Turning off notifications', api.POST('/api/users/notifications/unsubscribe', { body: { endpoint } }));

export const getFollowingIds = (id: string) =>
  ask('Loading the people that you follow', api.GET('/api/users/{id}/following', { params: { path: { id } } }));

export const searchUsers = (q: string) => ask('Searching people', api.GET('/api/users/search', { params: { query: { q } } }));

export const followUser = (targetId: string) => ask('Following', api.POST('/api/users/me/following/{targetId}', { params: { path: { targetId } } }));

export const unfollowUser = (targetId: string) => ask('Unfollowing', api.DELETE('/api/users/me/following/{targetId}', { params: { path: { targetId } } }));
