import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changeSettings, settingsVersion, syncSettings } from './accountSettings';
import { chooseCourse, chosenCourse } from './courses';
import { dailyGoal, readPreference, savePreference } from './preferences';
import { readChoice } from './theme';
import type { AccountSettings } from './types';

const ACCOUNT: AccountSettings = { course: 'en', dailyGoal: 100, sounds: false, theme: 'dark', reminderEmails: false };
const saved = vi.fn();
let isOnline = true;

beforeEach(() => {
  isOnline = true;
  saved.mockReset();
  const store = new Map<string, string>();
  vi.stubGlobal('window', Object.assign(globalThis, { matchMedia: () => ({ matches: false }) }));
  vi.stubGlobal('document', { documentElement: { dataset: {} }, cookie: '' });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
  vi.stubGlobal('fetch', vi.fn(async (request: Request) => {
    if (!isOnline) throw new TypeError('offline');
    saved(await request.json());
    return new Response(null, { status: 200 });
  }));
});

afterEach(() => vi.unstubAllGlobals());

describe('syncSettings', () => {
  it('uses the settings of the account in a new browser', async () => {
    await syncSettings('hana', ACCOUNT, settingsVersion());
    expect([chosenCourse().code, dailyGoal(), readChoice()]).toEqual(['en', 100, 'dark']);
    expect(saved).not.toHaveBeenCalled();
  });

  it('gives the account the choices that were made before it had any', async () => {
    chooseCourse('en');
    await syncSettings('hana', null, settingsVersion());
    expect(saved).toHaveBeenCalledWith({ course: 'en', dailyGoal: 50, sounds: true, theme: 'system', reminderEmails: true });
  });

  it('does not give the settings of one person to the next one', async () => {
    await syncSettings('hana', ACCOUNT, settingsVersion());
    await syncSettings('ken', null, settingsVersion());
    expect(saved).toHaveBeenLastCalledWith({ course: 'ja', dailyGoal: 50, sounds: true, theme: 'system', reminderEmails: true });
  });

  it('ignores an old answer when something changed on its way', async () => {
    const before = settingsVersion();
    await changeSettings(() => savePreference('goal', '20'));
    await syncSettings('hana', ACCOUNT, before);
    expect(dailyGoal()).toBe(20);
  });

  it('ignores an old answer when the last change was saved on its way', async () => {
    const saving = changeSettings(() => savePreference('goal', '20'));
    const before = settingsVersion();
    await saving;
    await syncSettings('hana', ACCOUNT, before);
    expect(dailyGoal()).toBe(20);
  });

  it('keeps a change that was made offline, and saves it later', async () => {
    await syncSettings('hana', ACCOUNT, settingsVersion());
    isOnline = false;
    expect(await changeSettings(() => savePreference('goal', '150'))).toBe(false);

    isOnline = true;
    await syncSettings('hana', ACCOUNT, settingsVersion());
    expect(saved).toHaveBeenLastCalledWith({ ...ACCOUNT, dailyGoal: 150 });
    expect(readPreference('unsaved')).toBeNull();
  });
});

it('saves quick changes in order', async () => {
  await Promise.all(['20', '100', '150'].map(goal => changeSettings(() => savePreference('goal', goal))));
  expect(saved).toHaveBeenLastCalledWith(expect.objectContaining({ dailyGoal: 150 }));
  expect(readPreference('unsaved')).toBeNull();
});
