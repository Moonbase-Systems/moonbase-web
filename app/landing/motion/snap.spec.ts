import { describe, expect, it } from 'vitest';

import { snapAhead } from './snap';

describe('snapAhead', () => {
  const stops = [0.8, 1.8];

  it('catches the scroll shortly before a stop, from both sides', () => {
    expect(snapAhead(0.6, 1, stops, 0.3)).toBe(0.8);
    expect(snapAhead(2, -1, stops, 0.3)).toBe(1.8);
  });

  it('never pulls back a visitor who has left a stop', () => {
    expect(snapAhead(0.85, 1, stops, 0.3)).toBe(0.85);
    expect(snapAhead(1.7, -1, stops, 0.3)).toBe(1.7);
  });

  it('leaves the scroll alone far from the stops', () => {
    expect(snapAhead(0.2, 1, stops, 0.3)).toBe(0.2);
  });
});
