/**
 * Keeps the scroll at a place that is easy to miss. A wheel that would carry the visitor past it stops there, and goes
 * on with the first new turn after the picture has been seen. Times are those of the scene, `now` is in milliseconds.
 */
export type HoldOptions = {
  at: number;
  /** Whether the visitor has seen what the place is for. */
  isSeen: () => boolean;
};

/** A pause between two events of the wheel that makes the second one a new turn, not the rest of the first. */
const QUIET = 140;
/** The scroll follows the wheel this long: without it, a link or a key moves the page, and they are never stopped. */
const FOLLOWS = 400;
/** Whatever happens, nobody is kept longer. */
const LONGEST = 6000;
/** This far away the place is ready to hold again. */
const AWAY = 0.4;

export const createHold = ({ at, isSeen }: HoldOptions) => {
  let state: 'ready' | 'holding' | 'free' = 'ready';
  let since = 0;
  let lastWheel = -Infinity;
  let lastTime: number | null = null;

  const catchIt = (now: number) => {
    state = 'holding';
    since = now;
  };
  const isPast = (from: number, to: number) => from !== to && (from - at) * (to - at) <= 0;

  return {
    /** `step` is how far the wheel would move the scene. True when it must not. */
    wheel: (time: number, step: number, now: number): boolean => {
      const isNewTurn = now - lastWheel > QUIET;
      lastWheel = now;
      if (state === 'ready' && isPast(time, time + step)) catchIt(now);
      if (state !== 'holding') return false;
      if ((isSeen() && isNewTurn) || now - since > LONGEST) state = 'free';
      return state === 'holding';
    },
    /** The page has scrolled. True when it has to go back to the place. */
    scroll: (time: number, now: number): boolean => {
      const from = lastTime ?? time;
      lastTime = time;
      if (state === 'free' && Math.abs(time - at) > AWAY) state = 'ready';
      const isByWheel = now - lastWheel < FOLLOWS;
      if (state === 'ready' && isByWheel && from !== at && isPast(from, time)) catchIt(now);
      // A link or a key takes the visitor away: let go
      if (state === 'holding' && !isByWheel && Math.abs(time - at) > AWAY) state = 'ready';
      return state === 'holding' && isByWheel;
    },
  };
};

export type Hold = ReturnType<typeof createHold>;
