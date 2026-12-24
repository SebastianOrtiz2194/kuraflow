import { describe, expect, it } from 'vitest';
import { initialsOf } from './names';

describe('initialsOf', () => {
  it.each([
    ['Hana Mori', 'HM'],
    ['  ana   maria ruiz ', 'AR'],
    ['kenji', 'K'],
    ['森 花', '森'],
    ['🐱 Tama', '🐱T'],
    ['', '?'],
  ])('%s gives %s', (name, initials) => {
    expect(initialsOf(name)).toBe(initials);
  });
});
