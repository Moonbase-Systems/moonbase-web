/*
 * The visit of the car: a small thing at the edge of the eye. It flies in from the side, a little downhill, a hole opens
 * in front of it, and it falls in. When and where, nobody knows.
 */
import type { Space } from '../utils/space.utils';
import { ease } from './flight';
import type { Random } from './glitch';

/** How open the hole is from a moment on, in seconds from when the car meets it. Every entry is a new set of cells. */
export type AnomalyStep = readonly [seconds: number, size: number];

export const HOLE: readonly AnomalyStep[] = [
  [-1.5, 0.2],
  [-1.32, 0.55],
  [-1.14, 1],
  [-0.5, 1],
  [0.5, 0.5],
  [0.68, 0.25],
  [0.86, 0],
];

/** The step of the hole that is seen now, or -1 while it is closed. */
export const stepAt = (steps: readonly AnomalyStep[], seconds: number): number => {
  const index = steps.findLastIndex(([from]) => from <= seconds);
  return (steps[index]?.[1] ?? 0) > 0 ? index : -1;
};

/** The light of the hole on the car, without steps. */
export const glowOf = (steps: readonly AnomalyStep[], seconds: number): number => {
  const [from, to] = [steps[0]?.[0] ?? 0, steps.at(-1)?.[0] ?? 0];
  return ease(from, from + 0.5, seconds) * (1 - ease(to - 0.8, to, seconds));
};

/** All lengths in pixels of the window. */
export type CarFlight = {
  /** Where the hole is. */
  x: number;
  y: number;
  /** To the right (1) or to the left (-1). */
  direction: 1 | -1;
  /** From the start to the hole, across and down. */
  across: number;
  down: number;
  /** Until it meets the hole. */
  seconds: number;
};

/** Pixels in a second across a window 1440 wide. */
const SPEED = 150;
/** The hole pulls: the car is this much faster there than on the way. */
const PULL = 0.25;
/** Seconds after which nothing of the visit is left. */
export const visitLength = ({ seconds }: CarFlight): number => seconds + (HOLE.at(-1)?.[0] ?? 0);

/** The part of the way to the hole that is done: 1 is in its cut, and it goes on beyond. */
export const carShare = (seconds: number, whole: number): number => {
  const time = seconds / whole;
  if (time >= 1) return 1 + (time - 1) * (1 + 2 * PULL);
  return (1 - PULL) * time + PULL * time ** 3;
};

/** Milliseconds to the next visit. The first one does not keep anybody waiting for long. */
export const CAR_PAUSE = { first: [5000, 14000], next: [15000, 45000], again: [1500, 3500] } as const;
export const carPause = (random: Random, [from, to]: readonly [number, number]): number =>
  from + random() * (to - from);

const TRIES = 40;
/** Where the hole may open, in shares of the window, and how steep the way is, in degrees. */
const PLACE = { x: [0.3, 0.7], y: [0.22, 0.82], slope: [8, 15] } as const;
/** It starts this far outside, and around the hole everything has to be empty. */
const OUTSIDE = 60;
/** Points around it that are looked at, close enough to find a line of text between them. */
const AROUND = [-48, -24, 0, 24, 48].flatMap((a) =>
  [-64, -48, -32, -16, 0, 16, 32, 48, 64].map((b) => [a, b] as const),
);
const LOOKS = 7;

/** A way that ends in an empty place and does not cross a picture on it. */
export const planCarFlight = (
  random: Random,
  { width, height, scale }: { width: number; height: number; scale: number },
  spaceAt: (x: number, y: number) => Space,
): CarFlight | null => {
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    const direction = random() < 0.5 ? 1 : -1;
    const x = carPause(random, PLACE.x) * width;
    const y = carPause(random, PLACE.y) * height;
    const across = (direction === 1 ? x : width - x) + OUTSIDE * scale;
    const down = across * Math.tan((carPause(random, PLACE.slope) * Math.PI) / 180);
    if (y - down < 0) continue;
    const isRoomy = AROUND.every(([a, b]) => spaceAt(x + a * scale, y + b * scale) === 'empty');
    if (!isRoomy) continue;
    const inside = across - OUTSIDE * scale;
    const isClear = Array.from({ length: LOOKS }, (_, index) => (index + 0.5) / LOOKS).every(
      (share) => spaceAt(x - direction * inside * share, y - (down * inside * share) / across) !== 'taken',
    );
    if (isClear) return { x, y, direction, across, down, seconds: across / (SPEED * scale) };
  }
  return null;
};
