const PATHS = {
  lessons: [
    'M16 7.2C12.9 4.2 8.3 3.6 3.6 4.9V20.3C8.3 19 12.9 19.6 16 22.6C19.1 19.6 23.7 19 28.4 20.3V4.9C23.7 3.6 19.1 4.2 16 7.2z',
    'M16 7.5V22',
    'M5.5 28.9q3.5 -2.6 7 0t7 0t7 0',
  ],
  flashcards: [
    'M8.3 23.3Q6.2 23.2 5.6 20.5L3.3 9.6Q2.7 6.5 5.8 5.8L16.3 3.6Q18.9 3.1 20 5.3',
    'M14 9.2H24.5Q28 9.2 28 12.7V25Q28 28.5 24.5 28.5H14Q10.5 28.5 10.5 25V12.7Q10.5 9.2 14 9.2z',
    'M14.2 20.2q2.52 -2.7 5.04 0t5.04 0',
  ],
  leaderboard: [
    'M9.2 4H22.8V11.5Q22.8 18.5 16 18.5T9.2 11.5z',
    'M9 7H4.6Q4.6 13.5 10.2 14.3M23 7H27.4Q27.4 13.5 21.8 14.3',
    'M16 19V24',
    'M5.5 28.6q3.5 -2.9 7 0t7 0t7 0',
  ],
  profile: [
    'M16 3.8A5.7 5.7 0 1 1 15.99 3.8z',
    'M5.5 27.5C6 21.5 10 18.8 16 18.8S26 21.5 26.5 27.5',
    'M5.5 27.9q3.5 -2.9 7 0t7 0t7 0',
  ],
  settings: [
    'M4 9.5H9.3M17.7 9.5H28',
    'M13.5 5.3A4.2 4.2 0 1 1 13.49 5.3z',
    'M4 22.5q2.2 -2.9 4.4 0t4.4 0M23.2 22.5H28',
    'M19 18.3A4.2 4.2 0 1 1 18.99 18.3z',
  ],
  notifications: [
    'M16 3.4V5.6',
    'M7 21.8C8.8 19.9 9.2 17.4 9.2 13.7C9.2 8.7 12 5.6 16 5.6S22.8 8.7 22.8 13.7C22.8 17.4 23.2 19.9 25 21.8z',
    'M9 27.6q2.33 -2.7 4.67 0t4.67 0t4.67 0',
  ],
  search: ['M14 4.6A9.4 9.4 0 1 1 13.99 4.6z', 'M9.6 14.6q2.2 -2.7 4.4 0t4.4 0', 'M21.2 21.2L27.6 27.6'],
};

export type IconName = keyof typeof PATHS;

/** Our own icons: the round line of the logo, each one with its small wave. */
export function Icon({ name, size = 25 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name].map(path => <path key={path} d={path} />)}
    </svg>
  );
}
