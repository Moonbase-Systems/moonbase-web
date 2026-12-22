/**
 * The way from the Earth to the Moon beside the page. Its stops are evenly spread, however long the sections are, so a
 * share of the way is not a share of the page. Heights are in pixels, shares from 0 to 1.
 */

/** The last sections may fit in one window. Their goals stay this far apart, so each of them can be reached. */
const LEAST = 80;
/** A section is the current one a little before its top arrives. */
const EARLY = { window: 0.45, section: 0.35 } as const;
/** Half of the width of the bend, in pixels. */
export const RAIL_BEND = 9;

/** Where the page has to stand for every section. `last` is as far as it can scroll. */
export const railGoals = (tops: readonly number[], last: number): number[] => {
  const goals = [...tops];
  let limit = last;
  for (let index = goals.length - 1; index > 0; index -= 1) {
    goals[index] = Math.max(0, Math.min(goals[index]!, limit));
    limit = goals[index]! - LEAST;
  }
  return goals;
};

const legOf = (goals: readonly number[], y: number) => {
  const next = goals.findIndex((goal) => goal > y);
  return next === -1 ? goals.length - 1 : Math.max(0, next - 1);
};

/** How much of the way is done when the page stands at `y`. */
export const railShare = (goals: readonly number[], y: number): number => {
  const leg = legOf(goals, y);
  const from = goals[leg]!;
  const to = goals[leg + 1];
  const part = to === undefined ? 0 : Math.max(0, (y - from) / (to - from));
  return (leg + part) / (goals.length - 1);
};

/** Where the page stands at a share of the way. */
export const railHeight = (goals: readonly number[], share: number): number => {
  const place = Math.min(1, Math.max(0, share)) * (goals.length - 1);
  const leg = Math.min(goals.length - 2, Math.floor(place));
  return goals[leg]! + (place - leg) * (goals[leg + 1]! - goals[leg]!);
};

/** The section that the visitor looks at. */
export const railStop = (goals: readonly number[], y: number, windowHeight: number): number => {
  const leg = legOf(goals, y);
  const next = goals[leg + 1];
  if (next === undefined) return leg;
  const early = Math.min(windowHeight * EARLY.window, (next - goals[leg]!) * EARLY.section);
  return y >= next - early ? leg + 1 : leg;
};

/** How far to the side the way goes, and how it leans there, in degrees. */
export const railBend = (share: number, height: number): { x: number; lean: number } => {
  const turn = share * Math.PI * 2;
  const slope = height > 0 ? (RAIL_BEND * Math.PI * 2 * Math.cos(turn)) / height : 0;
  return { x: RAIL_BEND * Math.sin(turn), lean: (-Math.atan(slope) * 180) / Math.PI };
};
