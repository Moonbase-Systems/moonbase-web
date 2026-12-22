import { describe, expect, it } from 'vitest';

import { timeCode } from './time-code.utils';

describe('timeCode', () => {
  it('counts frames, seconds, minutes and hours', () => {
    expect([0, 0.5, 1, 61.25, 3600].map(timeCode)).toEqual([
      '00:00:00:00',
      '00:00:00:12',
      '00:00:01:00',
      '00:01:01:06',
      '01:00:00:00',
    ]);
  });
});
