import { describe, expect, it } from 'vitest';

import { nearestTo } from './scroll.utils';

describe('nearestTo', () => {
  it('finds the closest value, the first one of two equal', () => {
    expect(nearestTo([10, 200, 400], 210)).toBe(1);
    expect(nearestTo([100, 300], 200)).toBe(0);
  });

  it('says when there is none', () => {
    expect(nearestTo([], 5)).toBe(-1);
  });
});
