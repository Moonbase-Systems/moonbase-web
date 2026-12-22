import { describe, expect, it } from 'vitest';

import { shareToFrame } from '../utils/film.utils';
import { advanceLeap, LEAP, leapShare, leapTarget } from './leap';

describe('leapTarget', () => {
  it('leaves the ground with the section partly in the window and is up when all of it is', () => {
    expect([0, LEAP.from, LEAP.to].map(leapTarget)).toEqual([0, 0, 1]);
    expect(leapTarget((LEAP.from + LEAP.to) / 2)).toBeCloseTo(0.5);
  });
});

describe('advanceLeap', () => {
  const play = (from: number, target: number, seconds: number) => {
    let moment = from;
    for (let time = 0; time < seconds; time += 1 / 60) moment = advanceLeap(moment, target, 1 / 60);
    return moment;
  };

  it('follows the scroll closely, up and down, and rests where the scroll rests', () => {
    expect(play(0, 0.5, 0.1)).toBeGreaterThan(0.25);
    expect(play(0, 0.5, 1)).toBe(0.5);
    expect(play(1, 0.2, 1)).toBe(0.2);
    expect(play(0.5, 0, 1)).toBe(0);
  });

  it('hovers at the highest point by his own clock', () => {
    expect(advanceLeap(1, 1, 1.225)).toBeCloseTo(1.25);
    expect(advanceLeap(1.75, 1, 2.45)).toBeCloseTo(1.25);
    expect(play(0, 1, 3)).toBeGreaterThan(1);
  });

  it('goes to the highest point by the shorter way before it comes down', () => {
    expect(advanceLeap(1.2, 0.5, 0.06)).toBeCloseTo(1.1);
    expect(advanceLeap(1.05, 0.5, 1)).toBe(1);
    expect(advanceLeap(1.8, 0.5, 0.06)).toBeCloseTo(1.9);
    expect(advanceLeap(1.95, 0.5, 1)).toBe(1);
  });
});

describe('leapShare', () => {
  it('shows the leap and then every frame of the hovering', () => {
    const frame = (moment: number) => 1 + shareToFrame(leapShare(moment), 168);
    expect([0, 1, 1.0001, 1.5, 1.9999].map(frame)).toEqual([1, 72, 73, 121, 168]);
  });
});
