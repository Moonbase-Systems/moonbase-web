import { describe, expect, it } from 'vitest';

import { DIRECTOR_STEPS } from '../constants/director';
import { advanceDirector, cameraOnAir, DIRECTOR_START, pickCamera } from './director.utils';

describe('director', () => {
  it('starts with the second camera', () => {
    expect(cameraOnAir(DIRECTOR_START)).toBe(1);
  });

  it('walks through the steps and begins again', () => {
    let state = DIRECTOR_START;
    for (let turn = 0; turn < DIRECTOR_STEPS.length; turn += 1) state = advanceDirector(state);
    expect(state).toEqual(DIRECTOR_START);
  });

  it('keeps a camera chosen by hand for one turn, then moves on', () => {
    const chosen = pickCamera(DIRECTOR_START, 3);
    expect(cameraOnAir(chosen)).toBe(3);

    const held = advanceDirector(chosen);
    expect(cameraOnAir(held)).toBe(3);

    const free = advanceDirector(held);
    expect(free).toEqual({ step: 1, manual: null, hold: 0 });
  });
});
