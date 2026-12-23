import { describe, expect, it } from 'vitest';
import { nextReviewLabel } from './reviewDates';

describe('nextReviewLabel', () => {
  it('says tomorrow for one day', () => {
    expect(nextReviewLabel(1)).toBe('Tomorrow');
  });

  it('counts longer waits in days', () => {
    expect(nextReviewLabel(15)).toBe('In 15 days');
  });
});
