import { describe, expect, it } from 'vitest';

import { faderValue, glide } from './desk.utils';

describe('faderValue', () => {
  const line = [
    [100, 300],
    [160, 200],
  ] as const;

  it('reads the position along the slanted line of the fader', () => {
    expect(faderValue([100, 300], line)).toBe(0);
    expect(faderValue([130, 250], line)).toBe(50);
    expect(faderValue([160, 200], line)).toBe(100);
  });

  it('ignores the distance to the side of the line and stops at its ends', () => {
    expect(faderValue([130 + 50, 250 + 30], line)).toBe(50);
    expect(faderValue([0, 900], line)).toBe(0);
    expect(faderValue([300, 0], line)).toBe(100);
  });
});

describe('glide', () => {
  it('arrives, does not overshoot, and depends on time and not on the number of steps', () => {
    const once = glide(0, 100, 0.2, 0.9);
    const twice = glide(glide(0, 100, 0.1, 0.9), 100, 0.1, 0.9);
    expect(once).toBeCloseTo(twice);
    expect(once).toBeLessThan(100);
    expect(glide(99.9999, 100, 1, 0.9)).toBe(100);
  });
});
