/*
 * The astronaut and the anomaly. The scroll only chooses what the scene goes to: nothing, the astronaut before the
 * camera, or the way out. The film gets there by its own clock, so a fall is a fall at any speed of the wheel.
 */
import { mapRange } from '../utils/film.utils';

/**
 * Times in heights of the window: 0 is the first section just before it leaves. The film lies between two sections and
 * reaches 0.3 of a window over the first and 0.18 over the next: the anomaly opens at the lower edge of the first one,
 * and he disappears at the upper edge of the next one. The heights are the ones in the styles of LandingAnomaly.vue.
 */
export const ANOMALY = {
  start: 'top 70%',
  /** On the way down: the anomaly opens, only the astronaut is left in the window, the scroll comes to rest. */
  opens: 0.14,
  alone: 0.96,
  rest: 1.1,
  /** The texts leave, the second anomaly takes him. */
  leaves: 1.13,
  closes: 1.15,
  /** On the way up the same things happen: he comes back, the texts leave, the first section returns, he is gone. */
  returns: 1.75,
  leavesUp: 1.05,
  aloneUp: 1.01,
  closesUp: 0.6,
  /** The next section fills most of the window: he falls onto its upper edge. */
  passed: 1.85,
  /** Here the exit is over, however fast the wheel. */
  over: 2.05,
  length: 2.3,
  /** Into the scene from close by; out of it, in both directions, after one turn of the wheel. */
  stops: [
    { at: 0, up: 1.09 },
    { at: 1.1, down: 0.45, up: 0.74 },
    { at: 1.85, down: 0.74 },
  ],
} as const;

/** The three shots in the frames of the finished render, counted from 1. */
export const SHOTS = { fall: [1, 84], front: [85, 180], exit: [181, 216] } as const;

/**
 * The way through the film as one line of frames: the fall, a moment in which he hangs still, one place for the whole
 * front view, whose loop has a clock of its own, and the exit.
 */
const STILL = SHOTS.fall[1] - 1;
const FRONT = STILL + 14;
const EXIT = FRONT + 1;
const END = EXIT + SHOTS.exit[1] - SHOTS.exit[0];

export type AnomalyGoal = 'before' | 'fall' | 'front' | 'after';

/** The place of the scene when it has reached its goal. */
export const ANOMALY_PLACES: Readonly<Record<AnomalyGoal, number>> = {
  before: 0,
  /** He hangs over the first section for as long as it is there. */
  fall: STILL,
  front: FRONT,
  after: END,
};

/** Frames per second: as filmed, back up, and for a visitor who has already left the shot. */
const SPEED = { forward: 24, back: 60, hurry: 240 } as const;

/** Time slows down here: the camera frame is drawn in, then the first line comes. */
const SLOW = 52;
const ALMOST_STILL = 66;

/** Then the texts of the next section come up to the ones of the camera. */
const OFF = EXIT + 6;

/**
 * A change of the camera, in seconds since it began: the old picture breaks, the screen is dark, the new picture lands.
 * One dark moment only: the page must not flash.
 */
export const CUT = { dark: 0.12, lands: 0.26, over: 0.4 } as const;

export type CutStage = 'breaks' | 'dark' | 'lands';

export const cutStage = (seconds: number): CutStage | null => {
  if (seconds < CUT.dark) return 'breaks';
  if (seconds < CUT.lands) return 'dark';
  return seconds < CUT.over ? 'lands' : null;
};

export type AnomalyShot = keyof typeof SHOTS;

export type AnomalyScroll = { time: number; direction: 1 | -1 };

export const anomalyGoal = ({ time, direction }: AnomalyScroll): AnomalyGoal => {
  const isDown = direction === 1;
  if (time < (isDown ? ANOMALY.opens : ANOMALY.closesUp)) return 'before';
  if (time < (isDown ? ANOMALY.alone : ANOMALY.aloneUp)) return 'fall';
  return time < (isDown ? ANOMALY.closes : ANOMALY.returns) ? 'front' : 'after';
};

/** The next place of the scene, `seconds` later. A cut takes no time, whatever moment of the loop is on the screen. */
export const advanceAnomaly = (place: number, scroll: AnomalyScroll, seconds: number): number => {
  const goal = ANOMALY_PLACES[anomalyGoal(scroll)];
  if (place === goal) return place;
  const direction = Math.sign(goal - place);
  if (place === FRONT) return FRONT + direction;

  const mustPass = (place - FRONT) * (goal - FRONT) < 0;
  // A visitor who already waits for the front view gets it sooner, and one who scrolls on past it sooner still
  const forward =
    SPEED.forward *
    (place < FRONT ? mapRange(scroll.time, [ANOMALY.alone, ANOMALY.rest], [1, 1.6]) : 1) *
    (place < FRONT ? mapRange(scroll.time, [ANOMALY.rest + 0.02, ANOMALY.closes], [1, 5]) : 1);
  const speed = mustPass ? SPEED.hurry : direction > 0 ? forward : SPEED.back;
  const next = place + direction * speed * seconds;
  if (mustPass && (next - FRONT) * direction >= 0) return FRONT + direction;
  // The last shot is over before the section moves away, also under a fast wheel
  const floor =
    direction > 0 && next >= EXIT ? mapRange(scroll.time, [ANOMALY.passed, ANOMALY.over], [EXIT, END]) : next;
  const moved = direction > 0 ? Math.max(next, floor) : next;
  return direction > 0 ? Math.min(moved, goal) : Math.max(moved, goal);
};

/** The second line answers the first one, so it waits until the new picture has been seen. In seconds since the cut. */
export const REPLY = 1.2;
/** Then the second line stands there too, and the visitor may go on. */
export const SEEN = 1.5;

/** What is on the screen at a place of the scene, `sinceCut` seconds after the camera has changed. */
export const anomalyView = (place: number, { time, direction }: AnomalyScroll, sinceCut = Infinity) => {
  const isFront = place === FRONT;
  const isDown = direction === 1;
  const isWanted =
    anomalyGoal({ time, direction }) === 'front' &&
    (isDown ? time < ANOMALY.leaves : time >= ANOMALY.leavesUp) &&
    place <= FRONT;
  const frame = isFront
    ? SHOTS.front[0]
    : place < FRONT
      ? Math.min(SHOTS.fall[0] + Math.floor(place), SHOTS.fall[1])
      : SHOTS.exit[0] + Math.floor(Math.max(place - EXIT, 0));
  return {
    /** As a share of the finished render. */
    share: (frame - 1) / (SHOTS.exit[1] - 1),
    shot: (isFront ? 'front' : place < FRONT ? 'fall' : 'exit') satisfies AnomalyShot as AnomalyShot,
    isFront,
    /** Before and after the film there is nothing to draw, only the page. */
    isIdle: place === 0 || place === END,
    /** The camera films him alone, and shortly on the way out. */
    hasFrame:
      place >= SLOW && place < OFF && time >= (isDown ? ANOMALY.alone : ANOMALY.leavesUp) && time < ANOMALY.returns,
    hasTitle: isWanted && place >= ALMOST_STILL,
    hasReply: isWanted && isFront && sinceCut >= REPLY,
  };
};
