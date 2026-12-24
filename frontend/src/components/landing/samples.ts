import type { Course } from '@/lib/courses';
import type { FlashcardResponse } from '@/lib/types';

interface Sample {
  /** How much the course has. A test compares it with the lessons themselves. */
  levels: string[];
  lessons: number;
  cards: number;
  about: string;
  /** The first lessons, with the names of their signs. */
  stops: [sign: string, name: string][];
  exercise: {
    /** Before and after the gap. */
    question: [string, string];
    options: string[];
    correct: number;
    explanation: string;
    lang: 'ja' | 'en';
  };
  card: Pick<FlashcardResponse, 'front' | 'back'>;
}

export const SAMPLES: Record<Course['code'], Sample> = {
  ja: {
    levels: ['N5', 'N4', 'N3'],
    lessons: 33,
    cards: 599,
    about: 'From the first particles to news and feelings, in the order of the JLPT.',
    stops: [['は', 'wa'], ['が', 'ga'], ['を', 'wo'], ['ます', 'masu'], ['私', 'Self-intro'], ['家', 'Family'], ['食', 'Food']],
    exercise: {
      question: ['ほん', 'よみます。'],
      options: ['を', 'に', 'は'],
      correct: 0,
      explanation: 'を marks what the action is done to: I read a book.',
      lang: 'ja',
    },
    card: {
      front: { text: '食べる', reading: 'たべる' },
      back: { text: 'to eat', example: '朝ご飯を食べます。 I eat breakfast.' },
    },
  },
  en: {
    levels: ['A1', 'A2', 'B1', 'B2', 'C1'],
    lessons: 55,
    cards: 999,
    about: 'From “I am” to the English of meetings and software teams, in the order of the CEFR.',
    stops: [['I', 'I, you'], ['-s', 'He, she'], ["don't", 'Negatives'], ['?', 'Questions'], ['hi', 'Greetings'], ['20', 'Numbers'], ['day', 'Days']],
    exercise: {
      question: ['She', 'coffee every morning.'],
      options: ['drink', 'drinks', 'drinking'],
      correct: 1,
      explanation: 'With he, she and it, the verb gets an -s.',
      lang: 'en',
    },
    card: {
      front: { text: 'find out', pronunciation: '/ˌfaɪnd ˈaʊt/' },
      back: { text: 'to learn something that you didn’t know', example: 'She found out that her flight was cancelled.' },
    },
  },
};
