/*
 * The leap of the astronaut at the bottom of the page. The scroll only says whether the section is there to be watched;
 * the leap itself takes the time that it takes on the Moon.
 */

/** Shares of the section that have come up into the window. Between them nothing changes its mind. */
export const LEAP = { starts: 0.8, returns: 0.5 } as const;

/** Seconds from the landing to the highest point, and back down for a visitor who leaves. */
const SECONDS = { up: 3, down: 1.4 } as const;

export type LeapGoal = 0 | 1;

export const leapGoal = (goal: LeapGoal, seen: number): LeapGoal => {
  if (seen >= LEAP.starts) return 1;
  return seen < LEAP.returns ? 0 : goal;
};

/** The next moment of the leap, `seconds` later: 0 is the landing, 1 the highest point. */
export const advanceLeap = (moment: number, goal: LeapGoal, seconds: number): number =>
  goal === 1 ? Math.min(moment + seconds / SECONDS.up, 1) : Math.max(moment - seconds / SECONDS.down, 0);
