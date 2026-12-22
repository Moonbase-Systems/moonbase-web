export type ScrollStop = {
  at: number;
  /** From how far above it a visitor who scrolls down is carried to the stop. */
  down?: number;
  /** From how far below it a visitor who scrolls up is carried to the stop. */
  up?: number;
};

/**
 * Where the scroll comes to rest. Only a stop that is ahead, in the direction of the scroll, and within its reach
 * catches it, so a visitor who leaves a stop is never pulled back to it. When the next stop reaches as far as this one,
 * a small turn of the wheel is enough to go on.
 */
export const snapAhead = (time: number, direction: number, stops: readonly ScrollStop[]): number => {
  const isDown = direction >= 0;
  const ahead = stops
    .map(({ at, down = 0, up = 0 }) => ({ at, distance: isDown ? at - time : time - at, reach: isDown ? down : up }))
    .filter(({ distance, reach }) => distance > 0 && distance <= reach)
    .sort((a, b) => a.distance - b.distance);
  return ahead[0]?.at ?? time;
};
