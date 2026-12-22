import { describe, expect, it } from 'vitest';

import { shareToFrame } from '../utils/film.utils';
import { advanceLeap, LEAP, leapGoal, leapShare } from './leap';

describe('leapGoal', () => {
  it('waits until the section can be seen', () => {
    expect(leapGoal(0, LEAP.starts - 0.01)).toBe(0);
    expect(leapGoal(0, LEAP.starts)).toBe(1);
  });

  it('keeps him up until the section has mostly left', () => {
    expect(leapGoal(1, LEAP.returns)).toBe(1);
    expect(leapGoal(1, LEAP.returns - 0.01)).toBe(0);
  });
});

describe('advanceLeap', () => {
  it('takes three seconds up and hovers there', () => {
    expect(advanceLeap(0, 1, 1.5)).toBeCloseTo(0.5);
    expect(advanceLeap(0.9, 1, 1)).toBe(1);
    expect(advanceLeap(1, 1, 1.4)).toBeCloseTo(1.25);
    expect(advanceLeap(1.75, 1, 2.8)).toBeCloseTo(1.25);
  });

  it('goes to the highest point by the shorter way before it comes down', () => {
    expect(advanceLeap(1.2, 0, 0.16)).toBeCloseTo(1.1);
    expect(advanceLeap(1.05, 0, 1)).toBe(1);
    expect(advanceLeap(1.8, 0, 0.16)).toBeCloseTo(1.9);
    expect(advanceLeap(1.95, 0, 1)).toBe(1);
  });

  it('comes back down to the landing', () => {
    expect(advanceLeap(1, 0, 0.7)).toBeCloseTo(0.5);
    expect(advanceLeap(0.1, 0, 1)).toBe(0);
  });
});

describe('leapShare', () => {
  it('shows the leap and then every frame of the hovering', () => {
    const frame = (moment: number) => 1 + shareToFrame(leapShare(moment), 168);
    expect([0, 1, 1.0001, 1.5, 1.9999].map(frame)).toEqual([1, 72, 73, 121, 168]);
  });
});
