import type { components as ContentComponents } from './apiTypes/content';
import type { components as GamificationComponents } from './apiTypes/gamification';
import type { components as ProgressComponents } from './apiTypes/progress';
import type { components as UserComponents } from './apiTypes/user';

type Content = ContentComponents['schemas'];
type Gamification = GamificationComponents['schemas'];
type Progress = ProgressComponents['schemas'];
type User = UserComponents['schemas'];

export type LessonResponse = Content['LessonResponse'];
export type ModuleResponse = Content['ModuleResponse'];
export type LevelResponse = Content['LevelResponse'];
export type FlashcardDeckResponse = Content['FlashcardDeckResponse'];

export type UserProgressItem = Progress['UserProgress'];
export type SrsDueCard = Progress['SrsCard'];
export type CardSchedule = Progress['CardScheduleResponse'];
export type ReviewStats = Progress['SrsStatsResponse'];

export type LeaderboardEntry = Gamification['LeaderboardEntryDto'];
export type LeaderboardResponse = Gamification['LeaderboardResponse'];
export type UserProfile = Gamification['UserProfileDto'];
export type DailyQuest = Gamification['DailyQuestDto'];
export type ActivityItem = Gamification['ActivityItemDto'];

export type UserInfo = Omit<User['UserProfileResponse'], 'settings'> & { settings?: AccountSettings | null };
export type AppNotification = User['NotificationResponse'];
/** What everybody can see of a user. */
export type Person = User['UserBriefResponse'];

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

export type LessonDetailResponse = Omit<Content['LessonDetailResponse'], 'contents'> & { contents: LessonContentResponse[] };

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

export interface AccountSettings {
  course: 'ja' | 'en';
  dailyGoal: number;
  sounds: boolean;
  theme: 'light' | 'dark' | 'system';
  reminderEmails: boolean;
}
