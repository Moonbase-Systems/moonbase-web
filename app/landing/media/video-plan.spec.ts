import { describe, expect, it } from 'vitest';

import { keyOf, planFrames, runTo } from './video-plan';

const isKey = Array.from({ length: 24 }, (_, index) => index % 8 === 0);
const reach = { ahead: 3, behind: 2 };

describe('runTo', () => {
  it('starts at the key frame', () => {
    expect(keyOf(11, isKey)).toBe(8);
    expect(runTo(11, -1, isKey)).toEqual([8, 9, 10, 11]);
  });

  it('goes on from the last frame when it can', () => {
    expect(runTo(11, 9, isKey)).toEqual([10, 11]);
    expect(runTo(8, 7, isKey)).toEqual([8]);
  });

  it('leaves out what a jump has passed', () => {
    expect(runTo(17, 2, isKey)).toEqual([16, 17]);
  });

  it('starts anew on the way back', () => {
    expect(runTo(10, 11, isKey)).toEqual([8, 9, 10]);
  });
});

describe('planFrames', () => {
  it('looks ahead and keeps what has just passed', () => {
    const { wanted, keeps } = planFrames(5, 1, 24, isKey, reach);
    expect(wanted).toEqual([5, 6, 7, 8]);
    expect([2, 3, 4, 8, 9].map(keeps)).toEqual([false, true, true, true, false]);
  });

  it('keeps everything from the key frame on the way back', () => {
    const { wanted, keeps } = planFrames(14, -1, 24, isKey, reach);
    expect(wanted).toEqual([14, 13, 12, 11]);
    expect([7, 8, 16, 17].map(keeps)).toEqual([false, true, true, false]);
  });

  it('goes round in the part that repeats', () => {
    expect(planFrames(22, 1, 24, isKey, reach, [16, 23]).wanted).toEqual([22, 23, 16, 17]);
  });

  it('stops at the ends of the film', () => {
    expect(planFrames(23, 1, 24, isKey, reach).wanted).toEqual([23]);
    expect(planFrames(1, -1, 24, isKey, reach).wanted).toEqual([1, 0]);
  });
});
