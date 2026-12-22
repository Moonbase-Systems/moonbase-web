/*
 * The astronaut and the anomaly. The scroll only chooses what the scene goes to: nothing, the astronaut before the
 * camera, or the way out. The film gets there by its own clock, so a fall is a fall at any speed of the wheel.
 */
import { mapRange } from '../utils/film.utils';

/** Times in heights of the window. The scene starts when the section has come up to 0.3 below the top of the window. */
export const ANOMALY = {
  start: 'top 30%',
  /** On the way down: he falls in, the scroll comes to rest, the camera frame leaves, the second anomaly takes him. */
  opens: 0.04,
  rest: 1.1,
  leaves: 1.75,
  closes: 1.85,
  /** On the way up the same things happen while the section still stands: he comes back, the frame leaves, he is gone. */
  returns: 2.5,
  leavesUp: 0.72,
  closesUp: 0.62,
  /** The stage no longer sticks. */
  unpinned: 2.8,
  length: 3.8,
} as const;

/** The three shots in the frames of the finished render, counted from 1. */
export const SHOTS = { fall: [1, 84], front: [85, 180], exit: [181, 216] } as const;

/**
 * The way through the film as one line of frames: the fall, one place for the whole front view, whose loop has a clock
 * of its own, and the exit.
 */
const FRONT = SHOTS.fall[1];
const EXIT = FRONT + 1;
const END = EXIT + SHOTS.exit[1] - SHOTS.exit[0];

export type AnomalyGoal = 'before' | 'front' | 'after';

/** The place of the scene when it has reached its goal. */
export const ANOMALY_PLACES: Readonly<Record<AnomalyGoal, number>> = { before: 0, front: FRONT, after: END };

/** Frames per second: as filmed, back up, and for a visitor who has already left the shot. */
const SPEED = { forward: 24, back: 60, hurry: 240 } as const;

/** Time slows down here: the camera frame is drawn in, then the first line comes. */
const SLOW = 52;
const ALMOST_STILL = 66;

export type AnomalyScroll = { time: number; direction: 1 | -1 };

export const anomalyGoal = ({ time, direction }: AnomalyScroll): AnomalyGoal => {
  const isDown = direction === 1;
  if (time < (isDown ? ANOMALY.opens : ANOMALY.closesUp)) return 'before';
  return time < (isDown ? ANOMALY.closes : ANOMALY.returns) ? 'front' : 'after';
};

/** The next place of the scene, `seconds` later. A cut takes no time, whatever moment of the loop is on the screen. */
export const advanceAnomaly = (place: number, scroll: AnomalyScroll, seconds: number): number => {
  const goal = ANOMALY_PLACES[anomalyGoal(scroll)];
  if (place === goal) return place;
  const direction = Math.sign(goal - place);
  if (place === FRONT) return FRONT + direction;

  const mustPass = (place - FRONT) * (goal - FRONT) < 0;
  // A visitor who scrolls on past the stop still meets the front view: the rest of the fall gets shorter
  const forward = SPEED.forward * (place < FRONT ? mapRange(scroll.time, [ANOMALY.rest + 0.05, 1.4], [1, 3]) : 1);
  const speed = mustPass ? SPEED.hurry : direction > 0 ? forward : SPEED.back;
  const next = place + direction * speed * seconds;
  if (mustPass && (next - FRONT) * direction >= 0) return FRONT + direction;
  // The last shot is over before the section moves away, also under a fast wheel
  const floor =
    direction > 0 && next >= EXIT ? mapRange(scroll.time, [ANOMALY.closes, ANOMALY.unpinned], [EXIT, END]) : next;
  const moved = direction > 0 ? Math.max(next, floor) : next;
  return direction > 0 ? Math.min(moved, goal) : Math.max(moved, goal);
};

/** What is on the screen at a place of the scene. */
export const anomalyView = (place: number, { time, direction }: AnomalyScroll) => {
  const isFront = place === FRONT;
  const isWanted =
    anomalyGoal({ time, direction }) === 'front' &&
    (direction === 1 ? time < ANOMALY.leaves : time >= ANOMALY.leavesUp) &&
    place <= FRONT;
  const frame = isFront
    ? SHOTS.front[0]
    : place < FRONT
      ? Math.min(SHOTS.fall[0] + Math.floor(place), SHOTS.fall[1])
      : SHOTS.exit[0] + Math.floor(Math.max(place - EXIT, 0));
  return {
    /** As a share of the finished render. */
    share: (frame - 1) / (SHOTS.exit[1] - 1),
    isFront,
    hasFrame: isWanted && place >= SLOW,
    hasTitle: isWanted && place >= ALMOST_STILL,
    hasReply: isWanted && isFront,
  };
};
