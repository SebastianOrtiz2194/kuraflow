import { useSyncExternalStore } from 'react';
import { chosenCourse, type Course } from './courses';

const never = () => () => {};

/** The course from the settings. The server doesn't know it, so it is null there. */
export function useChosenCourse(): Course | null {
  return useSyncExternalStore(never, chosenCourse, () => null);
}
