import { describe, expect, it } from 'vitest';

import { median, pickQuality, QUALITY_STEPS, SLOW_FRAME_MS } from './quality';

describe('pickQuality', () => {
  it('keeps the best step when it is fast enough', () => {
    expect(pickQuality(() => SLOW_FRAME_MS)).toEqual({ index: 0, frameMs: SLOW_FRAME_MS });
  });

  it('stops at the first step that is fast enough', () => {
    const measured: string[] = [];
    const { index } = pickQuality(({ id }) => {
      measured.push(id);
      return id === 'low' ? 10 : 100;
    });

    expect(QUALITY_STEPS[index]?.id).toBe('low');
    expect(measured).toEqual(['high', 'medium', 'low']);
  });

  it('reports the time of the last step when none is fast enough', () => {
    expect(pickQuality(() => 300)).toEqual({ index: QUALITY_STEPS.length - 1, frameMs: 300 });
  });
});

describe('median', () => {
  it('ignores a single slow frame', () => {
    expect(median([16, 17, 400, 16, 17])).toBe(17);
  });
});
