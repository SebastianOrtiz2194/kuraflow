import type { Page, Route } from '@playwright/test';
import type { AppNotification, CardSchedule, DailyQuest, FlashcardResponse, LessonDetailResponse, UserInfo, UserProfile } from '../src/lib/types';
import type { components } from '../src/lib/apiTypes/content';

type Course = components['schemas']['CourseResponse'];

/** Small answers in the shape of the real API, so the pages can be checked without the services. */
export const user: UserInfo = {
  id: 'user-1',
  email: 'hana@example.com',
  displayName: 'Hana Mori',
  avatarUrl: null,
  authProvider: 'LOCAL',
  preferredLanguageId: null,
  currentLevelId: null,
  timezone: 'UTC',
  createdAt: '2026-01-05T08:00:00Z',
  followersCount: 2,
  followingCount: 1,
  unreadNotifications: 1,
  settings: null,
};

const notifications: AppNotification[] = [
  { id: 'n1', type: 'FOLLOWER', subject: 'user-2', title: 'Kenji Abe follows you', body: 'Find them on the leaderboard, with your friends.', createdAt: new Date().toISOString(), isNew: true },
  { id: 'n2', type: 'BADGE', subject: 'STREAK_3', title: 'New badge: First Steps', body: 'Maintain a 3-day streak', createdAt: '2026-12-20T09:00:00Z', isNew: false },
];

export const profile: UserProfile = {
  userId: 'user-1',
  displayName: 'Hana Mori',
  avatarUrl: null,
  currentStreak: 6,
  longestStreak: 9,
  totalXp: 340,
  totalLessonsCompleted: 2,
  totalPerfectScores: 1,
  streakFreezes: 1,
  streakFreezePrice: 100,
  lastActivity: '2026-12-23',
  globalRank: 2,
  weeklyRank: 2,
  badges: [
    { badgeId: 'b1', code: 'STREAK_3', name: 'First Steps', description: 'Maintain a 3-day streak', iconUrl: '', category: 'STREAK', xpReward: 50, earnedAt: '2026-12-20T09:00:00Z' },
    { badgeId: 'b2', code: 'PERFECT_SCORE', name: 'Perfect 10', description: 'Score 100% on a lesson', iconUrl: '', category: 'MASTERY', xpReward: 50, earnedAt: '2026-12-22T09:00:00Z' },
  ],
};

const languages = [
  { id: 'ja', code: 'ja', name: 'Japanese', framework: 'JLPT', isActive: true },
  { id: 'en', code: 'en', name: 'English', framework: 'CEFR', isActive: true },
];

const levels = [
  { id: 'n5', languageId: 'ja', code: 'N5', name: 'Novice', description: 'First steps', sortOrder: 1, totalXpRequired: 1000 },
  { id: 'n4', languageId: 'ja', code: 'N4', name: 'Basic', description: 'Daily life', sortOrder: 2, totalXpRequired: 2000 },
  { id: 'n3', languageId: 'ja', code: 'N3', name: 'Middle', description: 'Nothing here yet', sortOrder: 3, totalXpRequired: 3000 },
];

const modules = [
  { id: 'grammar', levelId: 'n5', type: 'GRAMMAR', title: 'Basic Sentence Structure', description: 'Particles and verbs', sortOrder: 1, iconUrl: null },
  { id: 'words', levelId: 'n5', type: 'VOCABULARY', title: 'First Words', description: 'Family and food', sortOrder: 2, iconUrl: null },
  { id: 'verbs', levelId: 'n4', type: 'GRAMMAR', title: 'Verb Forms', description: 'Join two actions', sortOrder: 1 },
];

const lessons = [
  { id: 'wa', moduleId: 'grammar', title: 'は (wa) Particle', shortTitle: 'wa', sign: 'は', description: 'The topic of a sentence', sortOrder: 1, estimatedMinutes: 10, xpReward: 20 },
  { id: 'wo', moduleId: 'grammar', title: 'を (wo) Particle', shortTitle: 'wo', sign: 'を', description: 'The direct object', sortOrder: 2, estimatedMinutes: 10, xpReward: 20 },
  { id: 'food', moduleId: 'words', title: 'Food & Drink', shortTitle: 'Food', sign: '食', description: 'Words for every meal', sortOrder: 1, estimatedMinutes: 12, xpReward: 15 },
  { id: 'family', moduleId: 'words', title: 'Family Members', shortTitle: 'Family', sign: '家', description: 'Talk about your family', sortOrder: 2, estimatedMinutes: 12, xpReward: 15 },
  { id: 'te', moduleId: 'verbs', title: 'て Form', shortTitle: 'te', sign: 'て', description: 'The form for requests', sortOrder: 1, estimatedMinutes: 15, xpReward: 25 },
];

/** One step of each kind. */
const lesson: LessonDetailResponse = {
  ...lessons[1],
  contents: [
    { id: 'c1', contentType: 'EXPLANATION', sortOrder: 1, title: 'What を does', body: { html: '<p>を marks the <strong>direct object</strong>.</p><table><tr><th>Food</th><td>パン</td></tr></table>', tips: ['It sounds like "o".'] } },
    { id: 'c2', contentType: 'EXAMPLE', sortOrder: 2, title: null, body: { japanese: '水を飲みます。', reading: 'みずをのみます。', english: 'I drink water.' } },
    { id: 'c3', contentType: 'QUIZ_MCQ', sortOrder: 3, title: 'Pick the particle', body: { question: 'パン ＿ 食べます。', options: ['が', 'を', 'は'], correct: 1, explanation: 'Bread is what you eat.' } },
    { id: 'c4', contentType: 'QUIZ_FILLBLANK', sortOrder: 4, title: 'Fill in the gap', body: { sentence: 'He ___ like coffee.', answer: "doesn't", alternatives: ['does not'], explanation: 'He, she and it take doesn’t.' } },
    { id: 'c5', contentType: 'QUIZ_REORDER', sortOrder: 5, title: 'Build the sentence', body: { words: ['を', '水', '飲みます'], correct: ['水', 'を', '飲みます'], translation: 'I drink water.' } },
  ],
};

const decks = [
  { id: 'deck-1', moduleId: 'words', title: 'First Words', description: 'Family and food', cardCount: 2 },
  { id: 'deck-2', moduleId: 'grammar', title: 'Particles', description: 'は, が and を', cardCount: 2 },
];

const cards: FlashcardResponse[] = [
  { id: 'card-1', deckId: 'deck-1', front: { text: '水', reading: 'みず' }, back: { text: 'water', example: '水を飲みます。' }, tags: [] },
  { id: 'card-2', deckId: 'deck-1', front: { text: '家族', reading: 'かぞく' }, back: { text: 'family' }, tags: [] },
];

const dueCards = [{ id: 'srs-1', userId: 'user-1', flashcardId: 'card-1', easeFactor: 2.5, intervalDays: 1, repetitions: 1, nextReview: '2026-12-23', lastReviewed: '2026-12-22', status: 'LEARNING' }];

/** The first card is due, and the second one is new. */
const schedule: CardSchedule[] = cards.map((card, i) => ({
  flashcardId: card.id,
  nextReview: i === 0 ? '2026-01-10T00:00:00Z' : null,
  daysByQuality: i === 0 ? { 0: 1, 1: 1, 2: 1, 3: 6, 4: 6, 5: 8 } : { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
}));

const quests: DailyQuest[] = [
  { id: 'q1', title: 'Finish 2 lessons', targetCount: 2, currentCount: 1, xpReward: 30, completed: false, claimed: false },
  { id: 'q2', title: 'Review 5 cards', targetCount: 5, currentCount: 5, xpReward: 20, completed: true, claimed: true },
  { id: 'q3', title: 'Earn 40 XP', targetCount: 40, currentCount: 25, xpReward: 40, completed: false, claimed: false },
  { id: 'q4', title: 'Get 100% in a lesson', targetCount: 1, currentCount: 1, xpReward: 50, completed: true, claimed: false },
];

const ranking = [
  { rank: 1, userId: 'user-2', displayName: 'Kenji Abe', avatarUrl: null, score: 420 },
  { rank: 2, userId: 'user-1', displayName: 'Hana Mori', avatarUrl: null, score: 340 },
  { rank: 3, userId: 'user-3', displayName: 'Ana Ruiz', avatarUrl: null, score: 210 },
  { rank: 4, userId: 'user-4', displayName: 'Tom Reed', avatarUrl: null, score: 90 },
];

/** The last days, today included. The learner took the day before yesterday off, and a freeze saved it. */
function activityDays(days: number) {
  return Array.from({ length: days }, (_, i) => {
    const ago = days - 1 - i;
    const studied = ago < 8 && ago !== 2;
    return {
      date: new Date(Date.now() - ago * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      count: studied ? 2 : 0,
      xp: studied ? 20 : 0,
      level: studied ? 2 : 0,
    };
  });
}

const progress = [
  { id: 'p1', userId: 'user-1', lessonId: 'wa', status: 'COMPLETED', score: 100, attempts: 1, xpEarned: 20, startedAt: null, completedAt: '2026-12-22T09:00:00Z', lastAccessed: '2026-12-22T09:00:00Z' },
];

const history = [
  { type: 'REVIEW_COMPLETED', description: 'Reviewed a flashcard', xpEarned: 5, timestamp: '2026-12-22T09:10:00Z' },
  { type: 'REVIEW_COMPLETED', description: 'Reviewed a flashcard', xpEarned: 5, timestamp: '2026-12-22T09:09:00Z' },
  { type: 'LESSON_COMPLETED', description: 'Completed lesson', xpEarned: 20, timestamp: '2026-12-22T09:00:00Z' },
];

function courseWith(code: string): Course {
  return {
    language: languages.find(language => language.code === code)!,
    levels: levels.map(level => ({
      level,
      modules: modules.filter(item => item.levelId === level.id).map(item => ({
        module: item,
        lessons: lessons.filter(({ moduleId }) => moduleId === item.id),
        decks: decks.filter(({ moduleId }) => moduleId === item.id),
      })),
    })),
  };
}

const page = (content: unknown[]) => ({ content, totalElements: content.length, totalPages: 1, number: 0, size: 100 });

function answer(path: string, query: URLSearchParams): unknown {
  if (path === '/users/me') return user;
  if (path === '/users/me/settings') return {};
  if (path === '/users/notifications') return notifications;
  if (path === '/users/notifications/read') return {};
  if (path === '/gamification/profile/me') return profile;
  if (path === '/gamification/profile/me/history') return history;
  if (path === '/gamification/profile/me/heatmap') return activityDays(Number(query.get('days')));
  if (path === '/gamification/streak/me/freeze') return {};
  if (path === '/gamification/quests/daily') return quests;
  if (/^\/gamification\/quests\/[^/]+\/claim$/.test(path)) return {};
  if (path === '/gamification/leaderboard/friends') {
    return { type: 'friends', entries: [{ ...ranking[1], rank: 1 }], currentUser: { ...ranking[1], rank: 1 }, totalParticipants: 1 };
  }
  if (path === '/users/user-1/following') return ['user-3'];
  if (path.startsWith('/users/me/following/')) return {};
  if (path === '/users/search') {
    return ranking.filter(person => person.displayName.toLowerCase().includes(query.get('q')!.toLowerCase()))
      .map(({ userId, displayName, avatarUrl }) => ({ id: userId, displayName, avatarUrl }));
  }
  if (path.startsWith('/gamification/leaderboard/')) {
    return { type: 'weekly', entries: ranking, currentUser: ranking[1], totalParticipants: ranking.length };
  }
  if (path === '/content/practice') return query.get('lessonIds') === 'wa' ? lesson.contents.filter(step => step.contentType.startsWith('QUIZ_')) : [];
  if (path === '/progress/practice') return {};
  if (path === '/progress') return progress;
  if (path === '/progress/srs/cards/due') return dueCards;
  if (path === '/progress/srs/stats') return { started: 8, familiar: 11, known: 5, dueNow: 1, dueWithinADay: 3 };
  if (path === '/progress/srs/schedule') return schedule.filter(item => query.get('cardIds')!.split(',').includes(item.flashcardId));
  if (path.startsWith('/content/courses/')) return courseWith(path.split('/').pop()!);
  if (path === '/content/lessons') return page(lessons.filter(item => item.moduleId === query.get('moduleId')));
  if (path.startsWith('/content/lessons/')) return { ...lesson, ...lessons.find(item => path.endsWith(`/${item.id}`)) };
  if (path.startsWith('/progress/lessons/')) return { lessonId: 'wo', bestScore: 100, attempts: 1, xpAwarded: 20 };
  if (path === '/content/flashcards/batch') return cards.filter(card => query.get('ids')!.split(',').includes(card.id));
  if (/^\/progress\/srs\/cards\/[^/]+\/review$/.test(path)) return dueCards[0];
  if (path === '/content/flashcards') return page(cards);
  return undefined;
}

async function respond(route: Route, origin: string) {
  const request = route.request();
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE',
  };
  if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
  const { pathname, searchParams } = new URL(request.url());
  const body = answer(pathname.replace(/^\/api/, ''), searchParams);
  return route.fulfill(body === undefined ? { status: 404, headers, json: {} } : { status: 200, headers, json: body });
}

export async function useFakeApi(browserPage: Page, baseURL: string) {
  await browserPage.route('**/api/**', route => respond(route, new URL(baseURL).origin));
}

export async function signInAsHana(browserPage: Page, baseURL: string) {
  const expires = Math.floor(Date.now() / 1000) + 3600;
  await browserPage.context().addCookies([{ name: 'kf_session', value: String(expires), url: baseURL }]);
}
