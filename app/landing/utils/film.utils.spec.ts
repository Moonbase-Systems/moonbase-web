import { describe, expect, it } from 'vitest';

import { LANDING_MEDIA } from '../constants/media';
import { frameToTime, progressToFrame } from './film.utils';

describe('progressToFrame', () => {
  it('runs from the first frame to the last one', () => {
    expect(progressToFrame(0, 180)).toBe(0);
    expect(progressToFrame(1, 180)).toBe(179);
  });

  it('rounds to the nearest frame', () => {
    expect(progressToFrame(0.5, 168)).toBe(84);
    expect(progressToFrame(0.002, 180)).toBe(0);
    expect(progressToFrame(0.004, 180)).toBe(1);
  });

  it('stays inside the film for values outside 0..1', () => {
    expect(progressToFrame(-2, 180)).toBe(0);
    expect(progressToFrame(3, 180)).toBe(179);
    expect(progressToFrame(Number.NaN, 180)).toBe(0);
  });
});

describe('frameToTime', () => {
  it('points at the middle of a frame', () => {
    expect(frameToTime(0, 24)).toBeCloseTo(1 / 48);
    expect(frameToTime(23, 24)).toBeCloseTo(23.5 / 24);
  });

  it('keeps the last frame of every scrubbed film before its end', () => {
    for (const { film } of [LANDING_MEDIA.separation, LANDING_MEDIA.translunar]) {
      expect(frameToTime(film.frames - 1, film.fps)).toBeLessThan(film.frames / film.fps);
    }
  });
});
