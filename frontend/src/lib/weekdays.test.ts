import { describe, expect, it } from 'vitest';
import { japaneseDate, kanjiNumber } from './weekdays';

describe('kanjiNumber', () => {
  it.each([
    [1, '一'],
    [6, '六'],
    [10, '十'],
    [11, '十一'],
    [20, '二十'],
    [23, '二十三'],
    [100, '百'],
    [105, '百五'],
    [365, '三百六十五'],
    [1110, '千百十'],
  ])('writes %i as %s', (value, text) => {
    expect(kanjiNumber(value)).toBe(text);
  });
});

describe('japaneseDate', () => {
  it('uses the Reiwa year', () => {
    expect(japaneseDate('2026-12-23')).toBe('令和八年十二月二十三日');
    expect(japaneseDate('2028-10-01')).toBe('令和十年十月一日');
  });
});
