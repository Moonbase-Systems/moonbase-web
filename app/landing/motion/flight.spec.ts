import { describe, expect, it } from 'vitest';

import { along, ease, follow, passage, type Point, sway } from './flight';

describe('follow', () => {
  it('goes the same way at any frame rate', () => {
    const after = (frames: number) => {
      let value = 0;
      for (let index = 0; index < frames; index += 1) value = follow(value, 10, 5, 1 / frames);
      return value;
    };
    expect(after(30)).toBeCloseTo(after(144), 9);
    expect(after(60)).toBeGreaterThan(9.9);
    expect(follow(3, 10, 5, 0)).toBe(3);
  });
});

describe('sway', () => {
  it('stays between -1 and 1 and never stands still for long', () => {
    for (let time = 0; time < 200; time += 0.5) {
      expect(Math.abs(sway(time, 7, 11, 4))).toBeLessThanOrEqual(1);
      const reach = [0, 1, 2, 3].map((step) => sway(time + step, 7, 11, 4));
      expect(Math.max(...reach) - Math.min(...reach)).toBeGreaterThan(0.05);
    }
  });
});

describe('ease', () => {
  it('starts and ends softly and holds its ends', () => {
    expect([0, 2, 3, 4, 9].map((value) => ease(2, 4, value))).toEqual([0, 0, 0.5, 1, 1]);
  });
});

describe('passage', () => {
  it('counts from the window edges and goes on beyond them', () => {
    expect(passage(900, 900, [1, 0])).toBeCloseTo(0);
    expect(passage(450, 900, [1, 0])).toBe(0.5);
    expect(passage(-90, 900, [1, 0])).toBeCloseTo(1.1);
  });
});

describe('along', () => {
  const PATH: Point[] = [
    [0, 0],
    [10, 5],
    [20, 0],
    [40, 10],
  ];

  it('meets every point', () => {
    PATH.forEach(([x, y], index) => {
      const [a, b] = along(PATH, index / 3);
      expect(a).toBeCloseTo(x, 9);
      expect(b).toBeCloseTo(y, 9);
    });
  });

  it('has no jump and no corner, not even at its ends', () => {
    const step = 1e-3;
    const speed = (share: number) => {
      const [from, to] = [along(PATH, share), along(PATH, share + step)];
      return [(to[0] - from[0]) / step, (to[1] - from[1]) / step] as const;
    };
    for (let share = -0.3; share < 1.3; share += step) {
      const [now, next] = [speed(share), speed(share + step)];
      expect(Math.hypot(next[0] - now[0], next[1] - now[1])).toBeLessThan(1);
    }
  });
});
