/* How things fly on the front page: every place is a function of the time and of the scroll, so nothing ever jumps. */

export type Point = readonly [number, number];

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** Follows `target` softly; the same way in the same time, however many frames that takes. */
export const follow = (value: number, target: number, speed: number, seconds: number): number =>
  target + (value - target) * Math.exp(-speed * seconds);

/** A slow wave between -1 and 1 out of a few periods, in seconds, so that it does not seem to repeat. */
export const sway = (seconds: number, ...periods: readonly number[]): number =>
  periods.reduce((sum, period, index) => sum + Math.sin((seconds / period) * Math.PI * 2 + index * 1.7), 0) /
  periods.length;

export const ease = (from: number, to: number, value: number): number => {
  const share = clamp((value - from) / (to - from));
  return share * share * (3 - 2 * share);
};

/**
 * How far the scroll has brought a section: 0 when its top is `from` of the window from the top edge, 1 at `to`. It goes
 * on beyond both ends, so a thing can leave the window as calmly as it came.
 */
export const passage = (top: number, height: number, [from, to]: readonly [number, number]): number =>
  (top / height - from) / (to - from);

/** A point on a smooth curve through all of `points`; before the first and after the last it goes straight on. */
export const along = (points: readonly Point[], share: number): Point => {
  const last = points.length - 1;
  const at = (index: number): Point => {
    if (index < 0) return mirror(points[0]!, points[1]!);
    if (index > last) return mirror(points[last]!, points[last - 1]!);
    return points[index]!;
  };
  const position = share * last;
  const start = Math.min(Math.max(Math.floor(position), 0), last - 1);
  const [a, b, c, d] = [at(start - 1), at(start), at(start + 1), at(start + 2)];
  const t = position - start;
  const curve = (axis: 0 | 1) => {
    const [before, from, to, after] = [a[axis], b[axis], c[axis], d[axis]];
    if (t < 0) return from + ((to - before) / 2) * t;
    if (t > 1) return to + ((after - from) / 2) * (t - 1);
    return (
      from +
      (t / 2) * (to - before + t * (2 * before - 5 * from + 4 * to - after + t * (3 * (from - to) + after - before)))
    );
  };
  return [curve(0), curve(1)];
};

const mirror = (center: Point, point: Point): Point => [2 * center[0] - point[0], 2 * center[1] - point[1]];
