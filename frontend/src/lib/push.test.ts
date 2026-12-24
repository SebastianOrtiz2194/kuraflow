import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readPreference, savePreference } from './preferences';
import { stopNotificationsOfOthers, unsubscribeFromPushNotifications } from './push';

const unsubscribe = vi.fn(async () => true);

beforeEach(() => {
  unsubscribe.mockClear();
  const saved = new Map<string, string>();
  const subscription = { endpoint: 'https://push.example.com/1', unsubscribe };
  vi.stubGlobal('window', { PushManager: class {} });
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => ({ pushManager: { getSubscription: async () => subscription } }) } });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
  savePreference('notifications', 'hana');
});

afterEach(() => vi.unstubAllGlobals());

it('notifications are off in the settings even when the server could not be told', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

  await unsubscribeFromPushNotifications();
  expect(unsubscribe).toHaveBeenCalled();
  expect(readPreference('notifications')).toBeNull();
});

it('stops the notifications of the person before', async () => {
  await stopNotificationsOfOthers('ken');
  expect(unsubscribe).toHaveBeenCalled();
  expect(readPreference('notifications')).toBeNull();
});

it('keeps your own notifications', async () => {
  await stopNotificationsOfOthers('hana');
  expect(unsubscribe).not.toHaveBeenCalled();
  expect(readPreference('notifications')).toBe('hana');
});
