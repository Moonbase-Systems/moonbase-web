import { describe, expect, it } from 'vitest';

import { ENGINE, engineAt } from './engine';

const LOOP = 24 / 71;

describe('engineAt', () => {
  it.each([
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1080 },
  ])('covers the window at the start and stands at its right edge in the end ($width×$height)', (stage) => {
    const cover = Math.max(stage.width, (stage.height * 16) / 9);
    const start = engineAt(0, LOOP, stage);
    expect(start.x).toBeLessThanOrEqual(0);
    expect(start.y).toBeLessThanOrEqual(0);
    expect(start.x + cover).toBeGreaterThanOrEqual(stage.width);
    expect(start.text).toBe(0);

    const end = engineAt(ENGINE.length, LOOP, stage);
    expect(end.film).toBeCloseTo(LOOP);
    expect(end.x + cover * end.scale).toBeGreaterThanOrEqual(stage.width);
    expect(end.x).toBeGreaterThan(0);
    expect(end).toMatchObject({ aside: 1, text: 1 });
  });
});
