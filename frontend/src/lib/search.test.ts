import { expect, it } from 'vitest';
import type { LevelWithModules } from './courseProgress';
import { itemsOf, searchCatalog } from './search';

const level: LevelWithModules = {
  id: 'n5', languageId: 'ja', code: 'N5', name: 'Novice', sortOrder: 1, totalXpRequired: 0,
  modules: [{
    id: 'words', levelId: 'n5', type: 'VOCABULARY', title: 'First Words', sortOrder: 1,
    lessons: [{ id: 'food', moduleId: 'words', title: 'Food & Drink', description: 'Words for every meal', sortOrder: 1, estimatedMinutes: 12, xpReward: 15 }],
    decks: [{ id: 'deck', moduleId: 'words', title: 'Core Vocabulary', cardCount: 25 }],
  }],
};
const items = itemsOf('ja', [level]);
const find = (query: string) => searchCatalog(items, query).map(item => item.href);

it('finds modules, lessons and decks by any of their words', () => {
  expect(find('n5')).toEqual(['/lessons?course=ja&level=n5', '/lesson/food', '/flashcards/deck/deck']);
  expect(find('MEAL')).toEqual(['/lesson/food']);
  expect(find('25 cards vocabulary')).toEqual(['/flashcards/deck/deck']);
});

it('finds nothing without words, or when one of them is missing', () => {
  expect(find('   ')).toEqual([]);
  expect(find('food trains')).toEqual([]);
});
