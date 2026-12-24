import { chosenCourse, type Course } from './courses';
import { usePreference } from './usePreference';

/** The course from the settings. The server doesn't know it, so it is null there. */
export function useChosenCourse(): Course | null {
  return usePreference(chosenCourse);
}
