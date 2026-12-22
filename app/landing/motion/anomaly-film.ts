/*
 * The astronaut and the anomaly. The scroll leads the fall and the way out, frame by frame in both directions. Between
 * them the camera films his helmet for as long as the scroll rests there.
 */
import { mapRange } from '../utils/film.utils';

/**
 * Times in heights of the window: 0 is the first section just before it leaves. The film lies between two sections and
 * reaches a little over both: the anomaly opens at the lower edge of the first one, and he disappears at the upper edge
 * of the next one. The heights are the ones in the styles of LandingAnomaly.vue.
 */
export const ANOMALY = {
  start: 'top 97%',
  /** The anomaly opens and he falls out of it. */
  opens: 0.33,
  /** The first section is out of the window: the camera may film him. */
  alone: 0.96,
  /** The fall is over: a cut to his helmet, where the scroll comes to rest. */
  front: 1.21,
  rest: 1.4,
  /** The texts leave, a cut to the way out, and the second anomaly has taken him. */
  leaves: 1.525,
  closes: 1.53,
  passed: 2.15,
  length: 2.5,
  /** Only the helmet pulls: in the other shots the picture stays where the visitor stops. */
  stops: [{ at: 1.4, down: 0.19, up: 0.18 }],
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

/** The places of the scene at which nothing moves with the scroll. */
export const ANOMALY_PLACES = { before: 0, fall: STILL, front: FRONT, exit: EXIT, after: END } as const;

/** Seconds that the picture trails behind the scroll. */
const TRAIL = 0.05;
/** Frames per second: at least so fast to a cut, and through a shot that the visitor has already left. */
const SPEED = { cut: 60, hurry: 240 } as const;
/** So close to where the scroll wants it, in frames, the picture is there. */
const NEAR = 0.2;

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

/** Where the scroll wants the scene to be, as a place in its line of frames. */
export const anomalyTarget = (time: number): number => {
  if (time < ANOMALY.front) return mapRange(time, [ANOMALY.opens, ANOMALY.front], [0, STILL]);
  return time < ANOMALY.closes ? FRONT : mapRange(time, [ANOMALY.closes, ANOMALY.passed], [EXIT, END]);
};

/** The next place of the scene, `seconds` later. A cut takes no time, whatever moment of the loop is on the screen. */
export const advanceAnomaly = (place: number, time: number, seconds: number): number => {
  const target = anomalyTarget(time);
  if (place === target) return place;
  const direction = Math.sign(target - place);
  if (place === FRONT) return FRONT + direction;

  if ((place - FRONT) * (target - FRONT) < 0) {
    // Past the front view: it is not shown to a visitor who has already left it
    const next = place + direction * SPEED.hurry * seconds;
    return (next - FRONT) * direction >= 0 ? FRONT + direction : next;
  }
  const step = Math.abs(target - place) * (1 - Math.exp(-seconds / TRAIL));
  const next = place + direction * (target === FRONT ? Math.max(step, SPEED.cut * seconds) : step);
  return (target - next) * direction < NEAR ? target : next;
};

/** The second line answers the first one, so it waits until the new picture has been seen. In seconds since the cut. */
export const REPLY = 1.2;
/** So long a fast wheel is held at the helmet, in seconds since the cut. */
export const SEEN = 1;

/** What is on the screen at a place of the scene, `sinceCut` seconds after the camera has changed. */
export const anomalyView = (place: number, time: number, sinceCut = Infinity) => {
  const isFront = place === FRONT;
  const hasTexts = time >= ANOMALY.alone && time < ANOMALY.leaves && place <= FRONT;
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
    hasFrame: place >= SLOW && place < OFF && time >= ANOMALY.alone && time < ANOMALY.passed,
    hasTitle: hasTexts && place >= ALMOST_STILL,
    hasReply: hasTexts && isFront && sinceCut >= REPLY,
  };
};
