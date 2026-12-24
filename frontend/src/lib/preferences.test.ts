import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseCourse, chosenCourse } from './courses';
import { dailyGoal, notificationsAreOn, savePreference, soundsAreOn } from './preferences';

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('preferences', () => {
  it('starts with 50 XP, sounds and Japanese', () => {
    expect([dailyGoal(), soundsAreOn(), chosenCourse().code]).toEqual([50, true, 'ja']);
  });

  it.each(['', 'a lot', '0', '-20'])('uses 50 XP when the saved goal is "%s"', saved => {
    savePreference('goal', saved);
    expect(dailyGoal()).toBe(50);
  });

  it('remembers a choice until it is forgotten', () => {
    savePreference('goal', '100');
    savePreference('sounds', 'false');
    chooseCourse('en');
    expect([dailyGoal(), soundsAreOn(), chosenCourse().code]).toEqual([100, false, 'en']);

    savePreference('goal', null);
    savePreference('sounds', null);
    savePreference('course', null);
    expect([dailyGoal(), soundsAreOn(), chosenCourse().code]).toEqual([50, true, 'ja']);
  });

  it('understands a course that was saved with its levels', () => {
    savePreference('course', 'English (CEFR)');
    expect(chosenCourse().code).toBe('en');
  });

  it.each([['granted', true], ['denied', false], ['default', false]])('with the permission %s, notifications on is %s', (permission, isOn) => {
    vi.stubGlobal('Notification', { permission });
    savePreference('notifications', 'user-1');
    expect(notificationsAreOn()).toBe(isOn);
  });
});
