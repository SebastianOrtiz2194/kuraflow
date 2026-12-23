import { describe, expect, it } from 'vitest';
import { ferryTrack, onScreen, TRACK_TOP, TRACK_X, trainTrack } from './phoneTrack';

const numbers = (path: string) => [...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);

describe('onScreen', () => {
  it('grows without steps where the view opens up', () => {
    let last = onScreen(-1);
    for (let y = 0; y < 120; y += 0.5) {
      const next = onScreen(y);
      expect(next).toBeGreaterThan(last);
      last = next;
    }
    expect(onScreen(100) - onScreen(90)).toBeCloseTo(10);
  });
});

describe('trainTrack', () => {
  const track = trainTrack(390, 456, 719);

  it('starts outside the right edge and ends at the bottom of the list', () => {
    const done = numbers(track.done.rails);
    const ahead = numbers(track.ahead.rails);
    expect(done[0][0]).toBe(396);
    expect(done[0][1]).toBeLessThan(TRACK_TOP + 6);
    expect(ahead.at(-1)![1]).toBeCloseTo(719, 0);
  });

  it('runs straight down beside the list, and both parts meet at the mark', () => {
    const ahead = numbers(track.ahead.rails);
    expect(ahead.every(([x]) => Math.abs(x - TRACK_X) <= 6.1)).toBe(true);
    expect(numbers(track.done.rails).at(-1)![1]).toBeCloseTo(456, 0);
    expect(ahead[0][1]).toBeCloseTo(456, 0);
  });

  it('has nothing ahead when the level is done', () => {
    expect(trainTrack(390, 719, 719).ahead).toEqual({ sleepers: '', rails: '' });
  });
});

describe('ferryTrack', () => {
  it('leaves a wake up to the mark and buoys after it', () => {
    const { wake, buoys } = ferryTrack(430, 456, 719);
    expect(numbers(wake)[0][0]).toBeCloseTo(436, 0);
    expect(numbers(wake).at(-1)![1]).toBeCloseTo(456, 0);
    expect(buoys.length).toBeGreaterThan(10);
    expect(buoys.every(buoy => buoy.y > 456 && buoy.y < 719 && buoy.x === TRACK_X)).toBe(true);
  });
});
