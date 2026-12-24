import { describe, expect, it } from 'vitest';

import { createPace } from './pace.utils';

/** How many times the pace is too slow while frames come every `step` milliseconds. */
const run = (pace: ReturnType<typeof createPace>, step: number, from: number, to: number) => {
  let count = 0;
  for (let now = from; now < to; now += step) if (pace.step(now)) count += 1;
  return count;
};

describe('createPace', () => {
  it('is content with a smooth picture', () => {
    expect(run(createPace(), 1000 / 60, 0, 10_000)).toBe(0);
  });

  it('notices a jerky one after two looks', () => {
    const pace = createPace();
    expect(run(pace, 40, 0, 1900)).toBe(0);
    expect(run(pace, 40, 1900, 2200)).toBe(1);
  });

  it('forgives a single pause', () => {
    const pace = createPace();
    run(pace, 16, 0, 900);
    expect(run(pace, 16, 2500, 9000)).toBe(0);
  });

  it('does not count a rest', () => {
    const pace = createPace();
    for (let round = 0; round < 10; round += 1) {
      expect(run(pace, 16, round * 5000, round * 5000 + 700)).toBe(0);
      pace.rest();
    }
  });
});
