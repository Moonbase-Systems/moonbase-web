import { describe, expect, it } from 'vitest';

import { coast, createDeskPose, DESK_TURN, floatAt, softLimit } from './desk-pose';

const FRAME = 1 / 60;
const QUIET = { attention: 'none', passing: 0, isStill: false } as const;

/** Runs the desk for some time and returns its last position. */
const run = (pose: ReturnType<typeof createDeskPose>, from: number, seconds: number, options = {}) => {
  let last = pose.step(from, 0, { ...QUIET, ...options });
  for (let index = 1; index <= seconds / FRAME; index += 1) {
    last = pose.step(from + index * FRAME, FRAME, { ...QUIET, ...options });
  }
  return last;
};

describe('softLimit', () => {
  it('follows the hand within the limits and resists beyond them, without a jump at the limit', () => {
    expect(softLimit(30, [-50, 50], 10)).toBe(30);
    expect(softLimit(50.01, [-50, 50], 10)).toBeCloseTo(50.01, 3);
    expect(softLimit(60, [-50, 50], 10)).toBeLessThan(57);
    expect(softLimit(-900, [-50, 50], 10)).toBeCloseTo(-60);
  });
});

describe('coast', () => {
  it('lets a throw die away, the same at every frame rate', () => {
    const start = { angle: 0, speed: 100 };
    const once = coast(start, [-90, 90], 0.2);
    const twice = coast(coast(start, [-90, 90], 0.1), [-90, 90], 0.1);
    expect(once.angle).toBeCloseTo(twice.angle);
    expect(once.speed).toBeCloseTo(twice.speed);
    expect(once.speed).toBeLessThan(100);
  });

  it('comes back from beyond a limit', () => {
    let axis = { angle: 100, speed: 200 };
    for (let index = 0; index < 120; index += 1) axis = coast(axis, [-90, 90], FRAME);
    expect(axis.angle).toBeGreaterThanOrEqual(90);
    expect(axis.angle).toBeLessThan(90.1);
  });
});

describe('floatAt', () => {
  it('starts on the still picture and moves visibly within three seconds', () => {
    expect(Object.values(floatAt(0)).every((value) => value === 0)).toBe(true);
    const heights = Array.from({ length: 30 }, (_, index) => floatAt(index / 10).y);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.008);
  });
});

describe('createDeskPose', () => {
  it('turns with the hand, goes on after a throw and never gets past its limits for good', () => {
    const pose = createDeskPose();
    pose.hold(1);
    for (let index = 1; index <= 10; index += 1) pose.turn(4, -30, 1 + index * FRAME);
    const held = pose.step(1.17, FRAME, { ...QUIET, attention: 'hand' });
    expect(held.yaw).toBeCloseTo(40);
    expect(held.pitch).toBeGreaterThan(DESK_TURN.limits.pitch[0] - DESK_TURN.give);
    pose.release(1.17, true);
    const later = run(pose, 1.17, 2);
    expect(later.yaw).toBeGreaterThan(60);
    expect(later.pitch).toBeGreaterThanOrEqual(DESK_TURN.limits.pitch[0] - 0.1);
  });

  it('does not throw when the hand has stopped before', () => {
    const pose = createDeskPose();
    pose.hold(1);
    pose.turn(20, 0, 1.02);
    pose.release(1.4, true);
    expect(run(pose, 1.4, 1).yaw).toBeCloseTo(20);
  });

  it('goes home after a while without a touch, and not before', () => {
    const pose = createDeskPose();
    pose.hold(1);
    pose.turn(60, 20, 1.02);
    pose.release(2, true);
    expect(run(pose, 2, DESK_TURN.patience - 0.2).yaw).toBeCloseTo(60);
    // A hand on a fader keeps it where it is
    expect(run(pose, 5.8, 6, { attention: 'hand' }).yaw).toBeCloseTo(60);
    const home = run(pose, 11.8, DESK_TURN.patience + 6);
    expect(home.yaw).toBeCloseTo(0, 0);
    expect(home.pitch).toBeCloseTo(0, 0);
  });

  it('stops floating under a hand, where it is, and goes on afterwards', () => {
    const pose = createDeskPose();
    const caught = run(pose, 0, 1.2).float;
    const held = run(pose, 1.2, 3, { attention: 'hand' }).float;
    expect(Math.abs(held.y - caught.y)).toBeLessThan(0.002);
    expect(Math.abs(held.y)).toBeGreaterThan(0.005);
    expect(Math.abs(run(pose, 4.2, 2.5).float.y - held.y)).toBeGreaterThan(0.005);
  });

  it('only turns by hand when the visitor wants less motion', () => {
    const pose = createDeskPose();
    const still = { isStill: true, passing: 1 };
    pose.hold(1);
    pose.turn(500, 10, 1.02);
    pose.release(1.03, false);
    const later = run(pose, 1.03, 20, still);
    expect(later).toMatchObject({ yaw: DESK_TURN.limits.yaw[1], pitch: 10, isMoving: false });
    expect(Object.values(later.float).every((value) => Math.abs(value) === 0)).toBe(true);
    pose.goHome(false);
    expect(run(pose, 30, 0, still).yaw).toBe(0);
  });
});
