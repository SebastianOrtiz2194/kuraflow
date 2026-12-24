import { AccountSettings, AppNotification, LeaderboardResponse, UserProfile, ActivityItem, DailyQuest, ExerciseContent, CardSchedule, FlashcardDeckResponse, FlashcardResponse, Person, ReviewStats } from './types';
import { API_BASE_URL, apiFetch } from './session';
import type { ActivityDay } from './studyDays';

export interface SaveProgressRequest {
  score: number;
  /** How long the lesson took. */
  seconds: number;
}

export interface LessonCompletion {
  lessonId: string;
  bestScore: number;
  attempts: number;
  xpAwarded: number;
}

export interface UserProgressItem {
  id: string;
  userId: string;
  lessonId: string;
  status: string;
  score: number | null;
  attempts: number;
  xpEarned: number;
  startedAt: string | null;
  completedAt: string | null;
  lastAccessed: string | null;
}

export interface SrsDueCard {
  id: string;
  userId: string;
  flashcardId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReview: string;
  lastReviewed: string | null;
  status: string;
}

const GAMIFICATION_URL = process.env.NEXT_PUBLIC_GAMIFICATION_URL || 'http://localhost:8080/api/gamification';
const USERS_URL = process.env.NEXT_PUBLIC_USERS_URL || 'http://localhost:8080/api/users';

export async function saveLessonProgress(lessonId: string, data: SaveProgressRequest): Promise<LessonCompletion> {
  const response = await apiFetch(`${API_BASE_URL}/progress/lessons/${lessonId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to save lesson progress');
  return response.json();
}

/** Random exercises from these lessons, mixed with words of their decks. */
export async function getPractice(lessonIds: string[], limit: number): Promise<ExerciseContent[]> {
  const response = await apiFetch(`${API_BASE_URL}/content/practice?lessonIds=${lessonIds.join(',')}&limit=${limit}`);
  if (!response.ok) throw new Error('Failed to load the practice');
  return response.json();
}

export async function recordPractice(): Promise<void> {
  const response = await apiFetch(`${API_BASE_URL}/progress/practice`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to save the practice');
}

export async function getUserProgressList(): Promise<UserProgressItem[]> {
  const response = await apiFetch(`${API_BASE_URL}/progress`);
  if (!response.ok) throw new Error('Failed to fetch user progress');
  return response.json();
}

export async function getSrsDueCards(): Promise<SrsDueCard[]> {
  const response = await apiFetch(`${API_BASE_URL}/progress/srs/cards/due`);
  if (!response.ok) throw new Error('Failed to fetch SRS due cards');
  return response.json();
}

export async function getCardSchedules(cardIds: string[]): Promise<CardSchedule[]> {
  const response = await apiFetch(`${API_BASE_URL}/progress/srs/schedule?cardIds=${cardIds.join(',')}`);
  if (!response.ok) throw new Error('Failed to fetch review dates');
  return response.json();
}

export async function getReviewStats(): Promise<ReviewStats> {
  const response = await apiFetch(`${API_BASE_URL}/progress/srs/stats`);
  if (!response.ok) throw new Error('Failed to fetch review stats');
  return response.json();
}

export async function reviewSrsCard(flashcardId: string, quality: number): Promise<SrsDueCard> {
  const response = await apiFetch(`${API_BASE_URL}/progress/srs/cards/${flashcardId}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ quality }),
  });
  if (!response.ok) throw new Error('Failed to review SRS card');
  return response.json();
}

export async function getLeaderboard(type: 'weekly' | 'alltime' | 'friends'): Promise<LeaderboardResponse> {
  const response = await apiFetch(`${GAMIFICATION_URL}/leaderboard/${type}`);
  if (!response.ok) throw new Error('Failed to fetch leaderboard');
  return response.json();
}

export async function getUserProfile(): Promise<UserProfile> {
  const response = await apiFetch(`${GAMIFICATION_URL}/profile/me`);
  if (!response.ok) throw new Error('Failed to fetch user profile');
  return response.json();
}

export async function getActivityHistory(): Promise<ActivityItem[]> {
  const response = await apiFetch(`${GAMIFICATION_URL}/profile/me/history`);
  if (!response.ok) throw new Error('Failed to fetch activity history');
  return response.json();
}

/** One entry for each of the last days, today included. */
export async function getActivityDays(days: number): Promise<ActivityDay[]> {
  const response = await apiFetch(`${GAMIFICATION_URL}/profile/me/heatmap?days=${days}`);
  if (!response.ok) throw new Error('Failed to fetch activity days');
  return response.json();
}

export async function buyStreakFreeze(): Promise<void> {
  const response = await apiFetch(`${GAMIFICATION_URL}/streak/me/freeze`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to buy a streak freeze');
}

export async function getDailyQuests(): Promise<DailyQuest[]> {
  const response = await apiFetch(`${GAMIFICATION_URL}/quests/daily`);
  if (!response.ok) throw new Error('Failed to fetch daily quests');
  return response.json();
}

export async function claimQuest(questId: string): Promise<void> {
  const response = await apiFetch(`${GAMIFICATION_URL}/quests/${questId}/claim`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to claim the quest');
}

export async function getUserInfo(): Promise<import('./types').UserInfo> {
  const response = await apiFetch(`${USERS_URL}/me`);
  if (!response.ok) throw new Error('Failed to fetch user info');
  return response.json();
}

/** So that days start and end at the midnight of the learner. */
export async function saveTimezone(timezone: string): Promise<void> {
  const response = await apiFetch(`${USERS_URL}/me`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timezone }),
  });
  if (!response.ok) throw new Error('Failed to save the time zone');
}

export async function saveSettings(settings: AccountSettings): Promise<void> {
  const response = await apiFetch(`${USERS_URL}/me/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  if (!response.ok) throw new Error('Failed to save the settings');
}

export async function getNotifications(): Promise<AppNotification[]> {
  const response = await apiFetch(`${USERS_URL}/notifications`);
  if (!response.ok) throw new Error('Failed to fetch notifications');
  return response.json();
}

export async function markNotificationsRead(): Promise<void> {
  const response = await apiFetch(`${USERS_URL}/notifications/read`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to mark the notifications as read');
}

export async function getFollowingIds(userId: string): Promise<string[]> {
  const response = await apiFetch(`${USERS_URL}/${userId}/following`);
  if (!response.ok) throw new Error('Failed to fetch the people that you follow');
  return response.json();
}

export async function searchUsers(name: string): Promise<Person[]> {
  const response = await apiFetch(`${USERS_URL}/search?q=${encodeURIComponent(name)}`);
  if (!response.ok) throw new Error('Failed to search people');
  return response.json();
}

export async function followUser(targetId: string): Promise<void> {
  const response = await apiFetch(`${USERS_URL}/me/following/${targetId}`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to follow user');
}

export async function unfollowUser(targetId: string): Promise<void> {
  const response = await apiFetch(`${USERS_URL}/me/following/${targetId}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to unfollow user');
}

export async function getFlashcardDecks(moduleId: string): Promise<FlashcardDeckResponse[]> {
  const response = await apiFetch(`${API_BASE_URL}/content/flashcards/decks?moduleId=${moduleId}`);
  if (!response.ok) throw new Error('Failed to fetch flashcard decks');
  return response.json();
}

export async function getFlashcards(deckId: string): Promise<FlashcardResponse[]> {
  const response = await apiFetch(`${API_BASE_URL}/content/flashcards?deckId=${deckId}&pageSize=100`);
  if (!response.ok) throw new Error('Failed to fetch flashcards');
  const data = await response.json();
  return data.content || [];
}

export async function getFlashcardsByIds(ids: string[]): Promise<FlashcardResponse[]> {
  const response = await apiFetch(`${API_BASE_URL}/content/flashcards/batch?ids=${ids.join(',')}`);
  if (!response.ok) throw new Error('Failed to fetch flashcards');
  return response.json();
}

export async function getLanguages(): Promise<import('./types').LanguageResponse[]> {
  const response = await apiFetch(`${API_BASE_URL}/content/languages`);
  if (!response.ok) throw new Error('Failed to fetch languages');
  return response.json();
}

export async function getLevels(languageId: string): Promise<import('./types').LevelResponse[]> {
  const response = await apiFetch(`${API_BASE_URL}/content/levels?languageId=${languageId}`);
  if (!response.ok) throw new Error('Failed to fetch levels');
  const data = await response.json();
  return data.content || [];
}

export async function getModules(levelId: string): Promise<import('./types').ModuleResponse[]> {
  const response = await apiFetch(`${API_BASE_URL}/content/modules?levelId=${levelId}`);
  if (!response.ok) throw new Error('Failed to fetch modules');
  const data = await response.json();
  return data.content || [];
}

export async function getLesson(lessonId: string): Promise<import('./types').LessonDetailResponse> {
  const response = await apiFetch(`${API_BASE_URL}/content/lessons/${lessonId}`);
  if (!response.ok) throw new Error('Failed to load lesson');
  return response.json();
}

export async function getLessons(moduleId: string): Promise<import('./types').LessonResponse[]> {
  const response = await apiFetch(`${API_BASE_URL}/content/lessons?moduleId=${moduleId}`);
  if (!response.ok) throw new Error('Failed to fetch lessons');
  const data = await response.json();
  return data.content || [];
}
