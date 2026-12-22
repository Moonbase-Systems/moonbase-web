import type { LandingFilmSize } from '../models/landing-media.domain';

export const clamp = (value: number, min = 0, max = 1): number =>
  Number.isNaN(value) ? min : Math.min(Math.max(value, min), max);

/** The frame for a share of 0..1 of the film, from the first to the last one. */
export const shareToFrame = (share: number, frames: number): number => Math.round(clamp(share) * (frames - 1));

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

/** The frame closest to `target` that passes the test, or -1. */
export const nearestFrame = (target: number, frames: number, isReady: (index: number) => boolean): number => {
  for (let offset = 0; offset < frames; offset += 1) {
    if (target - offset >= 0 && isReady(target - offset)) return target - offset;
    if (target + offset < frames && isReady(target + offset)) return target + offset;
  }
  return -1;
};

/** Which frames to keep decoded around `center`, the most urgent first: a few ahead of the scroll, fewer behind it. */
export const decodeWindow = (
  center: number,
  direction: 1 | -1,
  frames: number,
  isReady: (index: number) => boolean,
  { ahead, behind }: { ahead: number; behind: number },
): number[] => {
  const walk = (step: 1 | -1, count: number) => {
    const found: number[] = [];
    for (let index = center + step; index >= 0 && index < frames && found.length < count; index += step) {
      if (isReady(index)) found.push(index);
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
