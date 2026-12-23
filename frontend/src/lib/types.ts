export interface LessonContentResponse {
  id: string;
  contentType: 'EXPLANATION' | 'EXAMPLE' | 'QUIZ_MCQ' | 'QUIZ_FILLBLANK' | 'QUIZ_REORDER' | 'AUDIO';
  sortOrder: number;
  title: string | null;
  body: ExplanationBody | ExampleBody | MCQBody | FillInTheBlankBody | ReorderBody | Record<string, unknown>;
}

export interface MCQBody {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface FillInTheBlankBody {
  sentence: string;
  correctAnswer: string;
  explanation?: string;
}

export interface ReorderBody {
  shuffledItems: string[];
  correctItems: string[];
  explanation?: string;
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
  pitch_accent?: string | number;
  english: string;
  audio_url?: string;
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
  reading?: string;
  audioUrl?: string;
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
  lastActivity: string | null;
  globalRank: number | null;
  weeklyRank: number | null;
  badges: UserBadge[];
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
}
