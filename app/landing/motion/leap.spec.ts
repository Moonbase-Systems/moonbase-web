import { describe, expect, it } from 'vitest';

import { advanceLeap, LEAP, leapGoal } from './leap';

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
  it('takes three seconds up and stays at the highest point', () => {
    expect(advanceLeap(0, 1, 1.5)).toBeCloseTo(0.5);
    expect(advanceLeap(0.9, 1, 1)).toBe(1);
  });

  it('comes back down to the landing', () => {
    expect(advanceLeap(1, 0, 0.7)).toBeCloseTo(0.5);
    expect(advanceLeap(0.1, 0, 1)).toBe(0);
  });
});
