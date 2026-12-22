/* The visit of the car: one hole opens and lets it out, it hangs in space for a while, another hole takes it back. */
import { ease } from './flight';

/** How open a hole is from a moment on. Every entry is a new set of cells. */
export type AnomalyStep = readonly [seconds: number, size: number];

export const FIRST_HOLE: readonly AnomalyStep[] = [
  [0, 0.2],
  [0.16, 0.55],
  [0.32, 1],
  [0.95, 1],
  [1.55, 0.5],
  [1.75, 0.25],
  [1.95, 0],
];
export const SECOND_HOLE: readonly AnomalyStep[] = [
  [3.05, 0.2],
  [3.22, 0.55],
  [3.4, 1],
  [4, 1],
  [4.65, 0.5],
  [4.82, 0.25],
  [5, 0],
];
export const VISIT_SECONDS = 5;

/** The step of a hole that is seen now, or -1 while it is closed. */
export const stepAt = (steps: readonly AnomalyStep[], seconds: number): number => {
  const index = steps.findLastIndex(([from]) => from <= seconds);
  return (steps[index]?.[1] ?? 0) > 0 ? index : -1;
};

const DROP = [0.4, 1.65] as const;
const FALL = [3.45, 4.55] as const;

/** Where the car is: -1 inside of the first hole, 0 hanging between the two, 1 inside of the second. */
export const carHeight = (seconds: number): number => {
  const drop = Math.min(Math.max((seconds - DROP[0]) / (DROP[1] - DROP[0]), 0), 1);
  const fall = Math.min(Math.max((seconds - FALL[0]) / (FALL[1] - FALL[0]), 0), 1);
  // It arrives fast and settles softly, and it leaves faster and faster
  return -((1 - drop) ** 3) + fall ** 2.2;
};

export const isCarThere = (seconds: number): boolean => seconds > DROP[0] && seconds < FALL[1];

/** The light of a hole on the car, without steps. */
export const glowOf = (steps: readonly AnomalyStep[], seconds: number): number => {
  const [from, to] = [steps[0]?.[0] ?? 0, steps.at(-1)?.[0] ?? 0];
  return ease(from, from + 0.5, seconds) * (1 - ease(to - 0.8, to, seconds));
};
