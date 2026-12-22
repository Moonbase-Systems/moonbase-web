/*
 * The leap of the astronaut at the bottom of the page. The scroll only says whether the section is there to be watched;
 * the leap itself takes the time that it takes on the Moon. At the highest point he hovers until the visitor leaves.
 */

/** Shares of the section that have come up into the window. Between them nothing changes its mind. */
export const LEAP = { starts: 0.8, returns: 0.5 } as const;

/** Seconds from the landing to the highest point, one turn of the hovering, and the way back for a visitor who leaves. */
const SECONDS = { up: 3, hover: 5.6, settle: 1.6, down: 1.4 } as const;

/** Frames of the finished render, counted from 1: the leap, then the hovering, whose end meets its beginning. */
const FRAMES = { top: 72, last: 168 } as const;

export type LeapGoal = 0 | 1;

export const leapGoal = (goal: LeapGoal, seen: number): LeapGoal => {
  if (seen >= LEAP.starts) return 1;
  return seen < LEAP.returns ? 0 : goal;
};

/** The next moment, `seconds` later: 0 is the landing, 1 the highest point, and from 1 to 2 he hovers. */
export const advanceLeap = (moment: number, goal: LeapGoal, seconds: number): number => {
  const isHovering = moment > 1;
  if (goal === 1) {
    if (moment < 1) return Math.min(moment + seconds / SECONDS.up, 1);
    return 1 + ((moment - 1 + seconds / SECONDS.hover) % 1);
  }
  if (!isHovering) return Math.max(moment - seconds / SECONDS.down, 0);
  // To the highest point by the shorter way, and down from there
  const step = seconds / SECONDS.settle;
  if (moment < 1.5) return Math.max(moment - step, 1);
  return moment + step >= 2 ? 1 : moment + step;
};

/** The place of a moment in the film, as a share of the finished render. */
export const leapShare = (moment: number): number => {
  const { top, last } = FRAMES;
  const frame = moment <= 1 ? 1 + moment * (top - 1) : top + 1 + Math.floor((moment - 1) * (last - top));
  return (frame - 1) / (last - 1);
};
