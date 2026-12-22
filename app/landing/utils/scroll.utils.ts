/** The index of the value closest to `target`; -1 for an empty list. */
export const nearestTo = (values: readonly number[], target: number): number =>
  values.reduce(
    (best, value, index) =>
      best < 0 || Math.abs(value - target) < Math.abs((values[best] ?? Infinity) - target) ? index : best,
    -1,
  );
