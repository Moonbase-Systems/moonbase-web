import { describe, expect, it } from 'vitest';

import { COMMANDER_LEVELS, COMMANDER_STEPS } from '../constants/commander';
import { applyStep, pressKey } from './commander.utils';

const DESK = { scene: 1, switches: [false, false, false] };

describe('commander desk', () => {
  it('moves one fader per step and repeats', () => {
    expect(applyStep(COMMANDER_LEVELS, 0)).toEqual([34, 38, 80]);
    expect(applyStep(COMMANDER_LEVELS, COMMANDER_STEPS.length + 1)).toEqual([72, 38, 62]);
  });

  it('chooses a scene with the first six keys', () => {
    expect(pressKey(DESK, 4)).toEqual({ desk: { ...DESK, scene: 4 }, event: { kind: 'scene', index: 4 } });
  });

  it('flips a switch with the last three keys', () => {
    const first = pressKey(DESK, 7);
    expect(first.desk.switches).toEqual([false, true, false]);
    expect(first.event).toEqual({ kind: 'switch', index: 1, on: true });
    expect(pressKey(first.desk, 7).desk.switches).toEqual([false, false, false]);
  });
});
