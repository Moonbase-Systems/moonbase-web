/** Below this many frames in a second the movement is seen as jerky. */
const LEAST = 45;
/** The length of one look, in milliseconds. */
const LOOK = 1000;
/** One slow look may be the browser that was busy with something else. */
const SLOW_LOOKS = 2;

/** Says whether the computer keeps up, from the times of the frames it draws one after another. */
export const createPace = () => {
  let began: number | null = null;
  let frames = 0;
  let slow = 0;

  return {
    /** A new frame at `now`, in milliseconds. True when there have been too few of them for a while. */
    step: (now: number): boolean => {
      began ??= now;
      const time = now - began;
      if (time < LOOK) {
        frames += 1;
        return false;
      }
      slow = (frames / time) * 1000 < LEAST ? slow + 1 : 0;
      began = now;
      frames = 1;
      if (slow < SLOW_LOOKS) return false;
      slow = 0;
      return true;
    },
    /** The next frame does not follow the last one: nothing moved in between. */
    rest: () => {
      began = null;
      frames = 0;
    },
  };
};
