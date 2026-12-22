import { describe, expect, it } from 'vitest';

import {
  decodeWindow,
  frameToShare,
  loadingOrder,
  loopFrame,
  mapRange,
  nearestFrame,
  pickSize,
  shareToFrame,
  shotOf,
} from './film.utils';

describe('shareToFrame', () => {
  it('covers the first and the last frame and stays inside', () => {
    expect([0, 0.5, 1, -1, 2, Number.NaN].map((share) => shareToFrame(share, 101))).toEqual([0, 50, 100, 0, 100, 0]);
  });
});

describe('films of one moment with different numbers of frames', () => {
  // A preview with frames 1, 4, … 70 of 72, and the hologram with all of them
  const preview = { frames: 24, span: [0, 69 / 71] as const };
  const full = { frames: 72, span: [0, 1] as const };

  it('show the same moment for the same share', () => {
    for (let frame = 0; frame < preview.frames; frame += 1) {
      const share = frameToShare(frame, preview.frames, preview.span);
      expect(shareToFrame(share, full.frames, full.span)).toBe(frame * 3);
      expect(shareToFrame(share, preview.frames, preview.span)).toBe(frame);
    }
  });

  it('hold the last frame after the end of the shorter one', () => {
    expect(shareToFrame(1, preview.frames, preview.span)).toBe(23);
  });
});

describe('mapRange', () => {
  it('moves a value to another range and keeps it inside', () => {
    expect([0, 1, 1.5, 2, 3].map((value) => mapRange(value, [1, 2], [10, 20]))).toEqual([10, 10, 15, 20, 20]);
    expect(mapRange(0.25, [0, 1])).toBe(0.25);
  });
});

describe('loadingOrder', () => {
  it('starts with a sparse grid that includes the last frame', () => {
    expect(loadingOrder(10, [4, 2, 1])).toEqual([
      [0, 4, 8, 9],
      [2, 6],
      [1, 3, 5, 7],
    ]);
  });

  it('lists every frame once', () => {
    const all = loadingOrder(124, [12, 4, 1]).flat();
    expect(all).toHaveLength(124);
    expect(new Set(all).size).toBe(124);
  });
});

describe('nearestFrame', () => {
  it('finds the closest ready frame on either side', () => {
    const ready = new Set([0, 8, 16]);
    const find = (target: number) => nearestFrame(target, [0, 19], (index) => ready.has(index));
    expect([1, 6, 13, 19].map(find)).toEqual([0, 8, 16, 16]);
  });

  it('says when there is none', () => {
    expect(nearestFrame(3, [0, 9], () => false)).toBe(-1);
  });
});

describe('shotOf', () => {
  it('ends a shot before the next cut', () => {
    expect([0, 83, 84, 179, 180, 215].map((frame) => shotOf(frame, 216, [84, 180]))).toEqual([
      [0, 83],
      [0, 83],
      [84, 179],
      [84, 179],
      [180, 215],
      [180, 215],
    ]);
    expect(shotOf(30, 72)).toEqual([0, 71]);
  });

  it('keeps the closest frame in its own shot', () => {
    const ready = new Set([72, 84, 96]);
    expect(nearestFrame(83, shotOf(83, 216, [84, 180]), (index) => ready.has(index))).toBe(72);
  });
});

describe('decodeWindow', () => {
  it('looks further ahead in the direction of the scroll', () => {
    const all = () => true;
    expect(decodeWindow(10, 1, 20, all, { ahead: 3, behind: 1 })).toEqual([10, 11, 12, 13, 9]);
    expect(decodeWindow(10, -1, 20, all, { ahead: 3, behind: 1 })).toEqual([10, 9, 8, 7, 11]);
  });

  it('skips what has not arrived and stops at the ends', () => {
    expect(decodeWindow(8, 1, 10, (index) => index % 4 === 0, { ahead: 3, behind: 2 })).toEqual([8, 4, 0]);
  });
});

describe('decodeWindow of a part that repeats', () => {
  it('goes from the last frame back to the first', () => {
    const all = () => true;
    expect(decodeWindow(8, 1, 20, all, { ahead: 3, behind: 1 }, [4, 9])).toEqual([8, 9, 4, 5, 7]);
    expect(decodeWindow(5, 1, 20, all, { ahead: 9, behind: 0 }, [4, 6])).toEqual([5, 6, 4]);
  });

  it('ends when the nearest loaded frame is still outside of the part', () => {
    const few = (index: number) => index === 2 || index === 6;
    expect(decodeWindow(2, 1, 20, few, { ahead: 3, behind: 1 }, [4, 9])).toEqual([2, 6]);
  });
});

describe('pickSize', () => {
  const sizes = [1920, 1280].map((width) => ({ folder: String(width), width, height: 0, bytes: 0 }));
  it('takes the smallest one that is large enough', () => {
    expect([800, 1280, 1600, 4000].map((width) => pickSize(sizes, width).width)).toEqual([1280, 1280, 1920, 1920]);
  });
});

describe('loopFrame', () => {
  it('starts at the first frame of the part and comes back to it after the last', () => {
    expect(loopFrame(0, [24, 71])).toBe(24);
    expect(loopFrame(0.99, [24, 71])).toBe(71);
    expect(loopFrame(1, [24, 71])).toBe(24);
  });
});
