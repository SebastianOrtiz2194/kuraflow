import { useSyncExternalStore } from 'react';
import { onPreferenceChange } from './preferences';

/** Changes with the setting. The server doesn't know it, so it is null there. */
export function usePreference<T>(read: () => T): T | null {
  return useSyncExternalStore<T | null>(onPreferenceChange, read, () => null);
}
