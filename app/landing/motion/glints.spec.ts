import { describe, expect, it } from 'vitest';

import { GLINT_TIMES, glintCount, planGlint } from './glints';

describe('glints', () => {
  const plans = Array.from({ length: 1000 }, () => planGlint(Math.random));

  it('flash at any time, some of them with rays', () => {
    for (const { wait, life, size } of plans) {
      expect(wait).toBeGreaterThanOrEqual(GLINT_TIMES.wait[0]);
      expect(life).toBeGreaterThanOrEqual(GLINT_TIMES.life[0]);
      expect(size).toBeLessThan(24);
    }
    const rays = plans.filter(({ hasRays }) => hasRays).length / plans.length;
    expect(rays).toBeGreaterThan(0.1);
    expect(rays).toBeLessThan(0.4);
  });

  it('are few in every window', () => {
    expect(glintCount(1440, 900)).toBe(10);
    expect(glintCount(390, 844)).toBe(5);
    expect(glintCount(5120, 2880)).toBe(22);
  });
});
