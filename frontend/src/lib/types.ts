interface LessonStep<Type extends string, Body> {
  id: string;
  contentType: Type;
  sortOrder: number;
  title: string | null;
  body: Body;
}

export type ExerciseContent =
  | LessonStep<'QUIZ_MCQ', MCQBody>
  | LessonStep<'QUIZ_FILLBLANK', FillInTheBlankBody>
  | LessonStep<'QUIZ_REORDER', ReorderBody>;

export type LessonContentResponse =
  | LessonStep<'EXPLANATION', ExplanationBody>
  | LessonStep<'EXAMPLE', ExampleBody>
  | ExerciseContent;

export interface MCQBody {
  question: string;
  options: string[];
  /** The position of the right option. */
  correct: number;
  explanation?: string;
}

export interface FillInTheBlankBody {
  /** Gaps are written as ___ or ＿＿. */
  sentence: string;
  /** The parts for different gaps are joined with " ... ". */
  answer: string;
  alternatives?: string[];
  explanation?: string;
}

export interface ReorderBody {
  words: string[];
  correct: string[];
  translation?: string;
}

export interface LessonDetailResponse {
  id: string;
  moduleId: string;
  title: string;
  shortTitle?: string | null;
  sign?: string | null;
  description: string;
  estimatedMinutes: number;
  xpReward: number;
  contents: LessonContentResponse[];
}

export interface LessonResponse {
  id: string;
  moduleId: string;
  title: string;
  /** A name that fits under a sign, like "Food". Older cached answers don't have it. */
  shortTitle?: string | null;
  /** The character or word that stands for the lesson, like 食. */
  sign?: string | null;
  description: string;
  sortOrder: number;
  estimatedMinutes: number;
  xpReward: number;
}

export interface ExplanationBody {
  html: string;
  tips?: string[];
}

export interface ExampleBody {
  japanese: string;
  reading?: string;
  english: string;
  notes?: string;
}

export interface ModuleResponse {
  id: string;
  levelId: string;
  type: string;
  title: string;
  description: string;
  sortOrder: number;
  iconUrl: string | null;
}

export interface LevelResponse {
  id: string;
  languageId: string;
  code: string;
  name: string;
  description: string;
  sortOrder: number;
  totalXpRequired: number;
}

export interface LanguageResponse {
  id: string;
  code: string;
  name: string;
  framework: string;
  isActive: boolean;
}

export interface FlashcardFront {
  text: string;
  /** Japanese cards have a reading, and English cards may have a pronunciation like /iːt/. */
  reading?: string;
  pronunciation?: string;
}

export interface FlashcardBack {
  text: string;
  example?: string;
  notes?: string;
}

export interface FlashcardResponse {
  id: string;
  deckId: string;
  front: FlashcardFront;
  back: FlashcardBack;
  tags: string[];
}

export interface FlashcardDeckResponse {
  id: string;
  moduleId: string;
  title: string;
  description: string;
  cardCount: number;
}

export interface SrsCard {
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

export interface CardSchedule {
  flashcardId: string;
  nextReview: string | null;
  daysByQuality: Record<number, number>;
}

/** Cards by how long they stay away: up to a week, up to three weeks, and longer. */
export interface ReviewStats {
  started: number;
  familiar: number;
  known: number;
  dueNow: number;
  dueWithinADay: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  score: number;
}

export interface LeaderboardResponse {
  type: 'weekly' | 'alltime';
  entries: LeaderboardEntry[];
  currentUser: LeaderboardEntry | null;
  totalParticipants: number;
}

export interface UserBadge {
  badgeId: string;
  code: string;
  name: string;
  description: string;
  iconUrl: string;
  category: string;
  xpReward: number;
  earnedAt: string;
}

export interface UserProfile {
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  currentStreak: number;
  longestStreak: number;
  totalXp: number;
  totalLessonsCompleted: number;
  totalPerfectScores: number;
  streakFreezes: number;
  /** In XP. */
  streakFreezePrice: number;
  lastActivity: string | null;
  globalRank: number | null;
  weeklyRank: number | null;
  badges: UserBadge[];
}

export interface DailyQuest {
  id: string;
  title: string;
  targetCount: number;
  currentCount: number;
  xpReward: number;
  completed: boolean;
  claimed: boolean;
}

export interface ActivityItem {
  type: string;
  description: string;
  xpEarned: number;
  timestamp: string;
}

export interface UserInfo {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  authProvider: string;
  preferredLanguageId: string | null;
  currentLevelId: string | null;
  timezone: string;
  createdAt: string;
  followersCount?: number;
  followingCount?: number;
  unreadNotifications?: number;
  /** Null until the learner saves them for the first time. */
  settings?: AccountSettings | null;
}

export interface AccountSettings {
  course: 'ja' | 'en';
  dailyGoal: number;
  sounds: boolean;
  theme: 'light' | 'dark' | 'system';
  reminderEmails: boolean;
}

export interface AppNotification {
  id: string;
  type: 'BADGE' | 'FOLLOWER';
  /** The code of the badge, or the id of the person who follows. */
  subject: string;
  title: string;
  body: string;
  createdAt: string;
  isNew: boolean;
}

/** What everybody can see of a user. */
export interface Person {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}
