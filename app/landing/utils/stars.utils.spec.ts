import { describe, expect, it } from 'vitest';

import { besideColumn, makeStars } from './stars.utils';

const field = { seed: 3, count: 30, width: 1440, height: 900, avoid: besideColumn };

describe('stars', () => {
  it('draws the same sky for the same seed', () => {
    expect(makeStars(field)).toEqual(makeStars(field));
    expect(makeStars({ ...field, seed: 4 })).not.toEqual(makeStars(field));
  });

  it('keeps out of the places it must avoid', () => {
    const stars = makeStars(field);
    expect(stars).toHaveLength(field.count);
    expect(stars.filter(({ x }) => besideColumn(x))).toEqual([]);
  });
});
