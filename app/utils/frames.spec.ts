import { describe, expect, it } from 'vitest';

import { frameStages, loadInBatches, nearestFrame } from './frames';

describe('frames', () => {
  it('splits a sequence into stages without loss or repeats', () => {
    const stages = frameStages(18, [8, 4, 1]);

    expect(stages.slice(0, 2)).toEqual([
      [0, 8, 16],
      [4, 12],
    ]);
    expect(stages.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: 18 }, (_, index) => index));
  });

  it('finds the nearest available frame', () => {
    const available = new Set([0, 4, 8]);
    const has = (index: number) => available.has(index);

    expect(nearestFrame(4, 10, has)).toBe(4);
    expect(nearestFrame(7, 10, has)).toBe(8);
    expect(nearestFrame(9, 10, has)).toBe(8);
    expect(nearestFrame(3, 10, () => false)).toBeUndefined();
  });

  it('loads every item within the limit', async () => {
    const done: number[] = [];
    let running = 0;
    let peak = 0;

    await loadInBatches(
      [0, 1, 2, 3, 4],
      2,
      async (item) => {
        peak = Math.max(peak, ++running);
        await Promise.resolve();
        running--;
        done.push(item);
      },
      new AbortController().signal,
    );

    expect(done.sort()).toEqual([0, 1, 2, 3, 4]);
    expect(peak).toBe(2);
  });

  it('stops when aborted', async () => {
    const controller = new AbortController();
    const done: number[] = [];

    await loadInBatches(
      [0, 1, 2],
      1,
      async (item) => {
        done.push(item);
        controller.abort();
      },
      controller.signal,
    );

    expect(done).toEqual([0]);
  });
});
