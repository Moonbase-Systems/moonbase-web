import { describe, expect, it } from 'vitest';

import { formatClock } from './clock.utils';

describe('formatClock', () => {
  it('pads every part', () => {
    expect(formatClock(0)).toBe('00:00:00');
    expect(formatClock(5057)).toBe('01:24:17');
  });

  it('carries into the next part', () => {
    expect(formatClock(3599)).toBe('00:59:59');
    expect(formatClock(3600)).toBe('01:00:00');
  });
});
