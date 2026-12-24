import { describe, expect, it } from 'vitest';
import { isApi, isSharedContent } from './offlineCache';

const api = (path: string) => new URL(path, 'http://localhost:8080');

describe('offline cache', () => {
  it('keeps the learning content', () => {
    expect(isSharedContent(api('/api/content/lessons/1'))).toBe(true);
    expect(isSharedContent(api('/api/content/flashcards?deckId=1'))).toBe(true);
  });

  it.each(['/api/users/me', '/api/progress', '/api/progress/srs/cards/due', '/api/gamification/profile/me', '/api/auth/refresh'])(
    'never keeps %s',
    path => {
      expect(isApi(api(path))).toBe(true);
      expect(isSharedContent(api(path))).toBe(false);
    },
  );
});
