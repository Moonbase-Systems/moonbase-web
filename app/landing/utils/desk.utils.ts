type Point = readonly [number, number];

/** The value 0..100 of a point next to the line of a fader. All points are in the same units and square. */
export const faderValue = ([x, y]: Point, [[x0, y0], [x1, y1]]: readonly [Point, Point]): number => {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const share = ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy);
  return Math.round(Math.min(Math.max(share, 0), 1) * 100);
};

/** One step of a value that glides to its target: it covers most of the way in `seconds`. */
export const glide = (value: number, target: number, delta: number, seconds: number): number => {
  const next = target + (value - target) * Math.exp((-delta / seconds) * 4);
  return Math.abs(target - next) < 0.001 ? target : next;
};
