/**
 * Where the scroll comes to rest. Only a stop that is ahead, in the direction of the scroll, and closer than `reach`
 * catches it, so a visitor who leaves a stop is never pulled back to it.
 */
export const snapAhead = (time: number, direction: number, stops: readonly number[], reach: number): number => {
  const ahead = stops
    .map((stop) => ({ stop, distance: (stop - time) * Math.sign(direction) }))
    .filter(({ distance }) => distance > 0 && distance <= reach)
    .sort((a, b) => a.distance - b.distance);
  return ahead[0]?.stop ?? time;
};
