import { describe, expect, it } from 'vitest';

import { LAUNCH, launchAt } from './launch';

describe('launchAt', () => {
  it('hands over from the key to the rocket in white, at the end of one film and the start of the other', () => {
    const before = launchAt(LAUNCH.white - 1e-9);
    const after = launchAt(LAUNCH.white);
    expect(before.isLaunched).toBe(false);
    expect(before.key).toBeCloseTo(1);
    expect(after).toMatchObject({ isLaunched: true, launch: 0 });
  });

  it('only moves forward', () => {
    let last = launchAt(0);
    for (let time = 0; time <= LAUNCH.length; time += 0.01) {
      const next = launchAt(time);
      expect(next.key).toBeGreaterThanOrEqual(last.key);
      expect(next.launch).toBeGreaterThanOrEqual(last.launch);
      last = next;
    }
    expect(last.launch).toBeCloseTo(1);
  });

  it('shows the heading at the start and when the rocket flies, and not over the white', () => {
    expect(launchAt(0).heading).toEqual({ opacity: 1, shift: -0 });
    expect(launchAt(LAUNCH.white).heading.opacity).toBe(0);
    expect(launchAt(LAUNCH.flying).heading).toEqual({ opacity: 1, shift: 0 });
  });
});
