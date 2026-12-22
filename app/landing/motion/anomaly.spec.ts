import { describe, expect, it } from 'vitest';

import { makeAnomaly } from './anomaly';
import { carHeight, FIRST_HOLE, glowOf, isCarThere, SECOND_HOLE, stepAt, VISIT_SECONDS } from './car-visit';
import type { Random } from './glitch';

const seeded = (seed: number): Random => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};
const HALF = 9;

describe('makeAnomaly', () => {
  it('uses every cell once and is the same for the same numbers', () => {
    const { cells } = makeAnomaly(seeded(5), HALF, 1);
    expect(cells).toEqual(makeAnomaly(seeded(5), HALF, 1).cells);
    expect(new Set(cells.map(({ column, row }) => `${column} ${row}`)).size).toBe(cells.length);
    expect(new Set(cells.map(({ missing }) => missing === -1)).size).toBe(2);
  });

  it('closes the whole width when it is open, so the car is never seen beyond the cut', () => {
    for (let seed = 1; seed < 40; seed += 1) {
      const { cells, cut } = makeAnomaly(seeded(seed), HALF, 1);
      for (let column = -HALF; column <= HALF; column += 1) {
        const row = cut[column + HALF + 1];
        const cell = cells.find((item) => item.column === column && item.row === row);
        expect(cell).toBeDefined();
        expect(cell?.isHologram).toBe(false);
        expect(cell?.missing).toBeLessThan(2);
      }
      for (const { column, row } of cells.filter(({ isHologram }) => isHologram)) {
        expect(row).toBeLessThan(cut[column + HALF + 1] ?? 0);
      }
    }
  });

  it('grows with its size', () => {
    const count = (size: number) => makeAnomaly(seeded(8), HALF, size).cells.length;
    expect(count(0.2)).toBeGreaterThan(2);
    expect(count(0.55)).toBeGreaterThan(count(0.2));
    expect(count(1)).toBeGreaterThan(count(0.55));
  });
});

describe('the visit of the car', () => {
  const frames = Array.from({ length: Math.ceil(VISIT_SECONDS * 120) }, (_, index) => index / 120);
  const sizeAt = (steps: typeof FIRST_HOLE, seconds: number) => steps[stepAt(steps, seconds)]?.[1] ?? 0;

  it('moves without jumps from one hole to the other', () => {
    for (const time of frames) {
      expect(Math.abs(carHeight(time + 1 / 120) - carHeight(time))).toBeLessThan(0.04);
    }
    expect(carHeight(0)).toBe(-1);
    expect(carHeight(VISIT_SECONDS)).toBe(1);
  });

  it('hangs in space for one and a half to two and a half seconds', () => {
    const still = frames.filter((time) => Math.abs(carHeight(time)) < 0.03).length / 120;
    expect(still).toBeGreaterThan(1.5);
    expect(still).toBeLessThan(2.7);
  });

  it('passes a hole only while that is fully open', () => {
    for (const time of frames.filter(isCarThere)) {
      if (carHeight(time) < -0.25) expect(sizeAt(FIRST_HOLE, time)).toBe(1);
      if (carHeight(time) > 0.05) expect(sizeAt(SECOND_HOLE, time)).toBe(1);
    }
  });

  it('starts and ends with nothing', () => {
    expect(isCarThere(0)).toBe(false);
    expect(isCarThere(VISIT_SECONDS)).toBe(false);
    expect(stepAt(SECOND_HOLE, VISIT_SECONDS)).toBe(-1);
    expect(glowOf(FIRST_HOLE, 0)).toBe(0);
    expect(glowOf(SECOND_HOLE, VISIT_SECONDS)).toBe(0);
  });
});
