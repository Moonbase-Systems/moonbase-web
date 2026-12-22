import type { LandingFilmSize } from '../models/landing-media.domain';

export const clamp = (value: number, min = 0, max = 1): number =>
  Number.isNaN(value) ? min : Math.min(Math.max(value, min), max);

/** The frame that shows the moment `share` (0..1 of the finished render), for a film whose frames cover `span` of it. */
export const shareToFrame = (share: number, frames: number, [from, to]: readonly [number, number] = [0, 1]): number =>
  frames < 2 ? 0 : Math.round(clamp((share - from) / (to - from)) * (frames - 1));

/** The moment that a frame shows. */
export const frameToShare = (frame: number, frames: number, [from, to]: readonly [number, number]): number =>
  frames < 2 ? from : from + (frame / (frames - 1)) * (to - from);

/** `value` moved from one range to another and kept inside of it. */
export const mapRange = (
  value: number,
  [from, to]: readonly [number, number],
  [start, end]: readonly [number, number] = [0, 1],
): number => start + clamp((value - from) / (to - from)) * (end - start);

/**
 * Frames in the order of loading: first a sparse grid over the whole film, then the gaps. This way a quick jump always
 * finds a frame nearby.
 */
export const loadingOrder = (frames: number, strides: readonly number[]): number[][] => {
  const seen = new Set<number>();
  return strides.map((stride, pass) => {
    const found: number[] = [];
    const add = (index: number) => {
      if (seen.has(index)) return;
      seen.add(index);
      found.push(index);
    };
    for (let index = 0; index < frames; index += stride) add(index);
    if (pass === 0) add(frames - 1);
    return found;
  });
};

/** The first and the last frame of the shot that `frame` belongs to. */
export const shotOf = (frame: number, frames: number, cuts: readonly number[] = []): [number, number] => [
  Math.max(0, ...cuts.filter((cut) => cut <= frame)),
  Math.min(frames, ...cuts.filter((cut) => cut > frame)) - 1,
];

/** The frame closest to `target` between `first` and `last` that passes the test, or -1. */
export const nearestFrame = (
  target: number,
  [first, last]: readonly [number, number],
  isReady: (index: number) => boolean,
): number => {
  for (let offset = 0; offset <= last - first; offset += 1) {
    if (target - offset >= first && isReady(target - offset)) return target - offset;
    if (target + offset <= last && isReady(target + offset)) return target + offset;
  }
  return -1;
};

/**
 * Which frames to keep decoded around `center`, the most urgent first: a few ahead of the scroll, fewer behind it. While
 * a part of the film repeats, its first frame follows its last one.
 */
export const decodeWindow = (
  center: number,
  direction: 1 | -1,
  frames: number,
  isReady: (index: number) => boolean,
  { ahead, behind }: { ahead: number; behind: number },
  loop: readonly [number, number] | null = null,
): number[] => {
  const walk = (step: 1 | -1, count: number) => {
    const found: number[] = [];
    let index = center;
    // Never more steps than frames: a center outside of the repeating part is not met again
    for (let steps = 1; steps < frames && found.length < count; steps += 1) {
      index += step;
      if (loop && step > 0 && index > loop[1]) index = loop[0];
      if (index < 0 || index >= frames || index === center) break;
      if (isReady(index) && !found.includes(index)) found.push(index);
    }
    return found;
  };
  return [...(isReady(center) ? [center] : []), ...walk(direction, ahead), ...walk(direction === 1 ? -1 : 1, behind)];
};

/** The smallest size that covers `width` device pixels, or the largest one there is. */
export const pickSize = (sizes: readonly LandingFilmSize[], width: number): LandingFilmSize => {
  const ordered = [...sizes].sort((a, b) => a.width - b.width);
  return (ordered.find((size) => size.width >= width) ?? ordered.at(-1)) as LandingFilmSize;
};

/** The frame of a repeating part after `turns` of it: 1.5 is the middle of the second turn. */
export const loopFrame = (turns: number, [first, last]: readonly [number, number]): number =>
  first + Math.floor((turns % 1) * (last - first + 1));
