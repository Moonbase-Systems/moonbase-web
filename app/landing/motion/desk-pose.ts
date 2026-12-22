/*
 * How the desk hangs in space: the hand of the visitor turns it, and by itself it floats. Plain numbers only, so three.js
 * stays out of here. Angles are in degrees, lengths in metres, times in seconds.
 */
import { glide } from '../utils/desk.utils';

type Range = readonly [number, number];
type Axis = { angle: number; speed: number };

export const DESK_TURN = {
  /** Round its own vertical axis, and towards the viewer: from low in front of it to nearly straight above. */
  limits: { yaw: [-150, 150], pitch: [-29, 45] },
  /** A hand can pull it this much over a limit, ever harder. */
  give: 14,
  /** A pull across the whole picture turns it this far. */
  reach: 210,
  /** The fastest throw, in degrees per second. */
  throw: 320,
  /** It goes back to its first position after this long without a touch. */
  patience: 4,
} as const;

/** How quickly a throw dies, a limit pulls back, and the desk goes home. */
const FRICTION = 2.8;
const PULL = 9;
const HOME = 1.5;

/** Follows the hand freely within the limits and resists more and more beyond them. */
export const softLimit = (angle: number, [low, high]: Range, give: number): number => {
  const over = angle > high ? angle - high : angle < low ? angle - low : 0;
  return over === 0 ? angle : angle - over + Math.sign(over) * give * (1 - Math.exp(-Math.abs(over) / give));
};

/** A spring that never swings over its target. Exact, so the frame rate does not matter. */
const spring = ({ angle, speed }: Axis, target: number, stiffness: number, delta: number): Axis => {
  const way = angle - target;
  const push = (speed + stiffness * way) * delta;
  const fade = Math.exp(-stiffness * delta);
  return { angle: target + (way + push) * fade, speed: (speed - stiffness * push) * fade };
};

/** One step without a hand on the desk: a throw that dies away, and a pull back from beyond a limit. */
export const coast = (axis: Axis, [low, high]: Range, delta: number): Axis => {
  if (axis.angle > high) return spring(axis, high, PULL, delta);
  if (axis.angle < low) return spring(axis, low, PULL, delta);
  const fade = Math.exp(-FRICTION * delta);
  return { angle: axis.angle + (axis.speed * (1 - fade)) / FRICTION, speed: axis.speed * fade };
};

/** Two waves whose periods never meet, so the float does not look like a loop. It starts from zero. */
const wave = (time: number, [size, period]: Range, [size2, period2]: Range): number =>
  size * Math.sin((time / period) * Math.PI * 2) + size2 * Math.sin((time / period2) * Math.PI * 2);

export const floatAt = (time: number) => ({
  x: wave(time, [0.007, 11.3], [0.002, 6.1]),
  y: wave(time, [0.0095, 5.3], [0.003, 8.9]),
  z: wave(time, [0.006, 9.1], [0.002, 5.7]),
  roll: wave(time, [2.1, 6.7], [0.6, 10.9]),
  yaw: wave(time, [3.8, 9.7], [1.2, 4.7]),
  pitch: wave(time, [1.9, 7.9], [0.6, 4.3]),
});

/**
 * How fast the float goes on while a hand works on the desk, and while a pointer is only near its controls. It slows down
 * where it is and does not go back to the middle, so nothing slips away from under the pointer.
 */
const PACE = { none: 1, near: 0.3, hand: 0.04 } as const;
/** What the way of the section through the window adds, for one half of a window. */
const PASSING = { yaw: -9, pitch: 8, y: -0.012 } as const;

export type DeskAttention = 'none' | 'near' | 'hand';

export const createDeskPose = () => {
  const axes = { yaw: { angle: 0, speed: 0 }, pitch: { angle: 0, speed: 0 } };
  const names = ['yaw', 'pitch'] as const;
  const { limits, give } = DESK_TURN;
  /** What the hand asks for, before the limits soften it. */
  const wish = { yaw: 0, pitch: 0 };
  let isHeld = false;
  let touchedAt = -Infinity;
  let turnedAt = -Infinity;
  let isGoingHome = false;

  let time = 0;
  let pace = 1;
  let share = 0;
  let passed = 0;

  const touch = (now: number) => {
    touchedAt = now;
    isGoingHome = false;
  };
  const clampSpeed = (speed: number) => Math.min(Math.max(speed, -DESK_TURN.throw), DESK_TURN.throw);

  return {
    /** Any touch puts off the way home. */
    touch,
    hold: (now: number) => {
      touch(now);
      isHeld = true;
      turnedAt = now;
      for (const name of names) {
        wish[name] = axes[name].angle;
        axes[name].speed = 0;
      }
    },
    /** The hand has moved by so many degrees. */
    turn: (yaw: number, pitch: number, now: number) => {
      if (!isHeld) return;
      touch(now);
      const delta = Math.max(now - turnedAt, 1 / 240);
      turnedAt = now;
      const step = { yaw, pitch };
      for (const name of names) {
        wish[name] += step[name];
        const angle = softLimit(wish[name], limits[name], give);
        // The average of the last moments: the speed of one event alone jumps
        const fresh = Math.exp(-delta / 0.05);
        axes[name].speed = clampSpeed(axes[name].speed * fresh + ((angle - axes[name].angle) / delta) * (1 - fresh));
        axes[name].angle = angle;
      }
    },
    /** Lets go. A hand that stopped before does not throw. */
    release: (now: number, canCoast: boolean) => {
      if (!isHeld) return;
      touch(now);
      isHeld = false;
      const isThrown = canCoast && now - turnedAt < 0.09;
      for (const name of names) {
        if (!isThrown) axes[name].speed = 0;
        if (!canCoast) axes[name].angle = Math.min(Math.max(axes[name].angle, limits[name][0]), limits[name][1]);
      }
    },
    /** From the keyboard: turns by about so many degrees and stops softly. */
    nudge: (yaw: number, pitch: number, now: number, canCoast: boolean) => {
      touch(now);
      const step = { yaw, pitch };
      for (const name of names) {
        const [low, high] = limits[name];
        if (canCoast) axes[name].speed = clampSpeed(axes[name].speed + step[name] * FRICTION);
        else axes[name].angle = Math.min(Math.max(axes[name].angle + step[name], low), high);
      }
    },
    goHome: (canCoast: boolean) => {
      if (canCoast) isGoingHome = true;
      else for (const name of names) axes[name] = { angle: 0, speed: 0 };
    },
    /**
     * One frame. `passing` is the place of the section in the window, from -1 (just above it) to 1 (just below it).
     * With `isStill` the desk goes only where the hand puts it.
     */
    step: (now: number, delta: number, options: { attention: DeskAttention; passing: number; isStill: boolean }) => {
      const { attention, passing, isStill } = options;
      if (attention === 'hand') touch(now);
      if (!isHeld && !isStill) {
        if (now - touchedAt > DESK_TURN.patience) isGoingHome = true;
        for (const name of names) {
          axes[name] = isGoingHome ? spring(axes[name], 0, HOME, delta) : coast(axes[name], limits[name], delta);
        }
      }

      pace = glide(pace, PACE[attention], delta, attention === 'none' ? 2 : 0.4);
      share = isStill ? 0 : glide(share, 1, delta, 2);
      passed = isStill ? 0 : glide(passed, passing, delta, 0.9);
      if (!isStill) time += delta * pace;
      const float = floatAt(time);
      return {
        yaw: axes.yaw.angle,
        pitch: axes.pitch.angle,
        float: {
          x: float.x * share,
          y: float.y * share + passed * PASSING.y,
          z: float.z * share,
          roll: float.roll * share,
          yaw: float.yaw * share + passed * PASSING.yaw,
          pitch: float.pitch * share + passed * PASSING.pitch,
        },
        isMoving: !isStill || isHeld,
      };
    },
  };
};

export type DeskPose = ReturnType<typeof createDeskPose>;
