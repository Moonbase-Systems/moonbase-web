/* Stars that flash in the empty places of the whole page: now here, now there, never many at once. */
import type { Random } from './glitch';

export type Glint = {
  /** Milliseconds of darkness before it, and of its light. */
  wait: number;
  life: number;
  /** Pixels across. */
  size: number;
  /** A brighter one, with four rays. */
  hasRays: boolean;
};

export const GLINT_TIMES = { wait: [600, 6500], life: [1100, 2800] } as const;
const SIZE = { point: [2, 3.4], rays: [13, 22] } as const;
const RAYS = 0.24;
/** So many of them take turns in a window of 1440 by 900, and never more than `most`. */
const COUNT = { usual: 10, least: 5, most: 22 } as const;

const between = (random: Random, [from, to]: readonly [number, number]) => from + random() * (to - from);

export const planGlint = (random: Random): Glint => {
  const hasRays = random() < RAYS;
  return {
    wait: between(random, GLINT_TIMES.wait),
    life: between(random, GLINT_TIMES.life),
    size: between(random, hasRays ? SIZE.rays : SIZE.point),
    hasRays,
  };
};

export const glintCount = (width: number, height: number): number =>
  Math.min(COUNT.most, Math.max(COUNT.least, Math.round((COUNT.usual * width * height) / (1440 * 900))));
