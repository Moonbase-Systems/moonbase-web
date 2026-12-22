import { describe, expect, it } from 'vitest';

import { makeAnomaly } from './anomaly';
import { type CarFlight, carShare, glowOf, HOLE, planCarFlight, stepAt, visitLength } from './car-visit';
import type { Random } from './glitch';

const seeded = (seed: number): Random => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};
const HALF = 5;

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
  const look = { width: 1440, height: 900, scale: 1 };
  const flights = Array.from({ length: 200 }, (_, index) =>
    planCarFlight(seeded(index + 1), look, () => 'empty'),
  ).filter((flight): flight is CarFlight => flight !== null);

  it('comes from both sides, always a little downhill, and from outside of the window', () => {
    expect(flights.length).toBeGreaterThan(190);
    expect(new Set(flights.map(({ direction }) => direction)).size).toBe(2);
    for (const { x, y, direction, across, down } of flights) {
      const start = x - direction * across;
      expect(start < 0 || start > look.width).toBe(true);
      expect(down / across).toBeGreaterThan(0.13);
      expect(down / across).toBeLessThan(0.28);
      expect(y - down).toBeGreaterThanOrEqual(0);
    }
  });

  it('does not come where it would cross a picture or fall into a text', () => {
    expect(planCarFlight(seeded(3), look, () => 'text')).toBeNull();
    expect(planCarFlight(seeded(3), look, (x) => (x < 300 || x > 1140 ? 'taken' : 'empty'))).toBeNull();
  });

  it('goes on without a jump and falls in only while the hole is open', () => {
    for (const { seconds: whole, across } of flights) {
      let last = carShare(0, whole);
      expect(last).toBe(0);
      for (let time = 1 / 60; time < whole + 1; time += 1 / 60) {
        const share = carShare(time, whole);
        expect(share).toBeGreaterThan(last);
        expect((share - last) * across).toBeLessThan(5);
        last = share;
        // From the nose at the cut to the tail behind it
        if (Math.abs(share - 1) * across < 45) expect(HOLE[stepAt(HOLE, time - whole)]?.[1]).toBe(1);
      }
    }
  });

  it('opens the hole in front of the car and leaves nothing behind', () => {
    const [flight] = flights;
    const opens = HOLE[0]![0];
    expect((1 - carShare(flight!.seconds + opens, flight!.seconds)) * flight!.across).toBeGreaterThan(120);
    expect(stepAt(HOLE, visitLength(flight!) - flight!.seconds)).toBe(-1);
    expect(glowOf(HOLE, opens)).toBe(0);
    expect(glowOf(HOLE, HOLE.at(-1)![0])).toBe(0);
  });
});
