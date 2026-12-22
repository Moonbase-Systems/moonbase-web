import { describe, expect, it } from 'vitest';

import { ANOMALY } from './anomaly-film';
import { ENGINE } from './engine';
import { snapAhead } from './snap';

/** One notch of a wheel in a window of usual height. */
const NOTCH = 0.1;

describe('snapAhead', () => {
  const stops = [
    { at: 0.8, down: 0.3, up: 0.3 },
    { at: 1.8, up: 0.3 },
  ];

  it('catches the scroll shortly before a stop', () => {
    expect(snapAhead(0.6, 1, stops)).toBe(0.8);
    expect(snapAhead(2, -1, stops)).toBe(1.8);
  });

  it('catches only in the directions that a stop is for', () => {
    expect(snapAhead(1.7, 1, stops)).toBe(1.7);
  });

  it('never pulls back a visitor who has left a stop', () => {
    expect(snapAhead(0.85, 1, stops)).toBe(0.85);
    expect(snapAhead(0.7, -1, stops)).toBe(0.7);
  });

  it('leaves the scroll alone far from the stops', () => {
    expect(snapAhead(0.2, 1, stops)).toBe(0.2);
  });
});

describe('the scenes', () => {
  it('let go of the visitor after one notch of the wheel', () => {
    const { rest, stops } = ANOMALY;
    // The film stays where the visitor stops
    expect(snapAhead(rest + NOTCH, 1, stops)).toBe(rest + NOTCH);
    expect(snapAhead(rest - NOTCH, -1, stops)).toBe(rest - NOTCH);
    // The scene of the engine is half a window long
    expect(snapAhead(NOTCH * 2, 1, ENGINE.stops)).toBe(1);
    expect(snapAhead(1 - NOTCH * 2, -1, ENGINE.stops)).toBe(0);
  });
});
