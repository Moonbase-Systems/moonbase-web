/** The frame for a scroll progress of 0..1, from the first to the last one. */
export const progressToFrame = (progress: number, frames: number): number => {
  const clamped = Number.isNaN(progress) ? 0 : Math.min(Math.max(progress, 0), 1);
  return Math.round(clamped * (frames - 1));
};

/** The middle of the frame: on a boundary a browser shows either of the two neighbours. */
export const frameToTime = (frame: number, fps: number): number => (frame + 0.5) / fps;
