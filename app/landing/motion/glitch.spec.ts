import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createGlitches,
  GLITCH_TIMES,
  glitchClipPath,
  type GlitchLook,
  makeGlitchShapes,
  planGlitch,
  type Random,
} from './glitch';

const seeded = (seed: number): Random => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

const LOOK: GlitchLook = { area: [0.2, 0.1, 0.8, 0.9], aspect: 16 / 9, cell: 0.02, clusters: 8 };

describe('makeGlitchShapes', () => {
  it('makes squares and triangles near their area, the same ones for the same numbers', () => {
    const shapes = makeGlitchShapes(seeded(7), LOOK);
    expect(shapes).toEqual(makeGlitchShapes(seeded(7), LOOK));
    expect(new Set(shapes.map(({ length }) => length))).toEqual(new Set([3, 4]));
    for (const [x, y] of shapes.flat()) {
      expect(x).toBeGreaterThanOrEqual(LOOK.area[0] - LOOK.cell - 1e-9);
      expect(x).toBeLessThanOrEqual(LOOK.area[2] + LOOK.cell + 1e-9);
      expect(y).toBeGreaterThanOrEqual(LOOK.area[1] - LOOK.cell * LOOK.aspect - 1e-9);
      expect(y).toBeLessThanOrEqual(LOOK.area[3] + LOOK.cell * LOOK.aspect + 1e-9);
    }
  });

  it('never covers a cell twice, because an even number of layers would open it again', () => {
    const cells = makeGlitchShapes(seeded(3), LOOK).map((shape) => {
      const left = Math.min(...shape.map(([x]) => x));
      const top = Math.min(...shape.map(([, y]) => y));
      return `${left.toFixed(4)} ${top.toFixed(4)}`;
    });
    expect(new Set(cells).size).toBe(cells.length);
  });
});

describe('planGlitch', () => {
  const random = seeded(11);
  const plans = Array.from({ length: 2000 }, () => planGlitch(random, LOOK));

  it('has no rhythm: some come one after another, others after a long quiet', () => {
    const waits = plans.map(({ wait }) => wait);
    const share = (test: (wait: number) => boolean) => waits.filter(test).length / waits.length;
    expect(share((wait) => wait <= GLITCH_TIMES.again[1])).toBeGreaterThan(0.35);
    expect(share((wait) => wait > 3000)).toBeGreaterThan(0.1);
    expect(Math.max(...waits)).toBeLessThanOrEqual(GLITCH_TIMES.quiet[1]);
    const sizes = plans.map(({ looks }) => looks[0]!.shapes.length);
    expect(Math.max(...sizes)).toBeGreaterThan(Math.min(...sizes) * 3);
  });

  it('comes more often where the look says so', () => {
    const waits = Array.from({ length: 500 }, () => planGlitch(random, { ...LOOK, quiet: [400, 1400] }).wait);
    expect(Math.min(...waits)).toBeGreaterThanOrEqual(400);
    expect(Math.max(...waits)).toBeLessThanOrEqual(1400);
  });

  it('never flashes more than three times within a second', () => {
    const starts: number[] = [];
    let now = 0;
    for (const { wait, looks } of plans) {
      now += wait;
      starts.push(now);
      now += looks.reduce((sum, { duration }) => sum + duration, 0);
    }
    starts.slice(3).forEach((start, index) => expect(start - starts[index]!).toBeGreaterThan(1000));
  });
});

describe('glitchClipPath', () => {
  it('closes every shape and goes back to the corner', () => {
    const path = glitchClipPath([
      [
        [0.1, 0.1],
        [0.2, 0.1],
        [0.2, 0.2],
      ],
    ]);
    expect(path).toBe('polygon(0% 0%, 10.00% 10.00%, 20.00% 10.00%, 20.00% 20.00%, 10.00% 10.00%, 0.00% 0.00%)');
  });
});

describe('createGlitches', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('alternates between shapes and quiet, and ends with the plain picture', () => {
    const log: boolean[] = [];
    const glitches = createGlitches(
      () => LOOK,
      (shapes) => log.push(shapes !== null),
      seeded(5),
    );
    glitches.start();
    expect(log).toEqual([]);
    vi.advanceTimersByTime(60000);
    expect(log).toContain(true);
    glitches.stop();
    expect(log.at(-1)).toBe(false);
    const { length } = log;
    vi.advanceTimersByTime(60000);
    expect(log).toHaveLength(length);
  });
});
