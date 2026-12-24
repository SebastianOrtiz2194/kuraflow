/** The settings that this browser remembers. */
const KEYS = {
  course: 'kuraflow_learning_language',
  goal: 'kuraflow_daily_xp_goal',
  sounds: 'kuraflow_sound_effects',
  /** The id of the person who turned them on. */
  notifications: 'kuraflow_push_owner',
  reminderEmails: 'kuraflow_reminder_emails',
  /** The id of the person that these settings belong to. */
  owner: 'kuraflow_settings_owner',
  /** The account doesn't have the last change yet. */
  unsaved: 'kuraflow_settings_unsaved',
} as const;

type Preference = keyof typeof KEYS;

export const DEFAULT_GOAL = 50;
const listeners = new Set<() => void>();

export function readPreference(name: Preference): string | null {
  return typeof window === 'undefined' ? null : localStorage.getItem(KEYS[name]);
}

/** Null forgets it. */
export function savePreference(name: Preference, value: string | null) {
  if (value === null) localStorage.removeItem(KEYS[name]);
  else localStorage.setItem(KEYS[name], value);
  listeners.forEach(listener => listener());
}

/** Calls back when a setting changes, in this tab or in another one. */
export function onPreferenceChange(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function dailyGoal(): number {
  const saved = Number(readPreference('goal'));
  return saved > 0 ? saved : DEFAULT_GOAL;
}

export const soundsAreOn = () => readPreference('sounds') !== 'false';

export const remindersAreOn = () => readPreference('reminderEmails') !== 'false';

/** The browser can take the permission away after you turned them on. */
export const notificationsAreOn = () =>
  readPreference('notifications') !== null && 'Notification' in window && Notification.permission === 'granted';
