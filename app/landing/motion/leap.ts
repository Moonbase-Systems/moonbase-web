/*
 * The leap of the astronaut at the bottom of the page. The scroll leads him up and down again. At the highest point he
 * hovers by his own clock until the visitor leaves.
 */
import { mapRange } from '../utils/film.utils';

/** Shares of the section that have come up into the window: he leaves the ground, and he is at the highest point. */
export const LEAP = { from: 0.37, to: 1 } as const;

/** Seconds that he trails behind the scroll, one turn of the hovering, and its end for a visitor who leaves. */
const SECONDS = { trail: 0.1, hover: 4.9, settle: 0.6 } as const;

/** Frames of the finished render, counted from 1: the leap, then the hovering, whose end meets its beginning. */
const FRAMES = { top: 72, last: 168 } as const;

/** So close to where the scroll wants him, he is there. */
const NEAR = 0.004;

/** Where the scroll wants him: 0 is the ground, 1 the highest point. */
export const leapTarget = (seen: number): number => mapRange(seen, [LEAP.from, LEAP.to]);

/** The next moment, `seconds` later: 0 is the landing, 1 the highest point, and from 1 to 2 he hovers. */
export const advanceLeap = (moment: number, target: number, seconds: number): number => {
  if (moment >= 1 && target === 1) return 1 + ((moment - 1 + seconds / SECONDS.hover) % 1);
  if (moment > 1) {
    // To the highest point by the shorter way, and down from there
    const step = seconds / SECONDS.settle;
    if (moment < 1.5) return Math.max(moment - step, 1);
    return moment + step >= 2 ? 1 : moment + step;
  }
  const next = moment + (target - moment) * (1 - Math.exp(-seconds / SECONDS.trail));
  return Math.abs(target - next) < NEAR ? target : next;
};

/** The place of a moment in the film, as a share of the finished render. */
export const leapShare = (moment: number): number => {
  const { top, last } = FRAMES;
  const frame = moment <= 1 ? 1 + moment * (top - 1) : top + 1 + Math.floor((moment - 1) * (last - top));
  return (frame - 1) / (last - 1);
};
