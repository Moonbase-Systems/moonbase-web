import { describe, expect, it } from 'vitest';

import { shareToFrame } from '../utils/film.utils';
import {
  advanceAnomaly,
  ANOMALY,
  ANOMALY_PLACES,
  anomalyGoal,
  type AnomalyScroll,
  anomalyView,
  SHOTS,
} from './anomaly-film';

const TICK = 1 / 60;
const FRAMES = SHOTS.exit[1];
const { before, front, after } = ANOMALY_PLACES;
const down = (time: number): AnomalyScroll => ({ time, direction: 1 });
const up = (time: number): AnomalyScroll => ({ time, direction: -1 });
const frameOf = (place: number, scroll: AnomalyScroll) => 1 + shareToFrame(anomalyView(place, scroll).share, FRAMES);

/** Lets the clock run until the scene has arrived: the frames that were shown, and how long it took. */
const play = (from: number, scroll: AnomalyScroll) => {
  const goal = ANOMALY_PLACES[anomalyGoal(scroll)];
  const frames = [frameOf(from, scroll)];
  let place = from;
  let ticks = 0;
  while (place !== goal && ticks < 1000) {
    place = advanceAnomaly(place, scroll, TICK);
    frames.push(frameOf(place, scroll));
    ticks += 1;
  }
  return { frames, seconds: ticks * TICK };
};

describe('anomalyGoal', () => {
  it('goes through the scene in both directions and turns back at once', () => {
    expect([0, 0.3, ANOMALY.rest, 1.9, 3].map((time) => anomalyGoal(down(time)))).toEqual([
      'before',
      'front',
      'front',
      'after',
      'after',
    ]);
    expect([3, 2, ANOMALY.rest, 0.5, 0].map((time) => anomalyGoal(up(time)))).toEqual([
      'after',
      'front',
      'front',
      'before',
      'before',
    ]);
  });
});

describe('advanceAnomaly', () => {
  it('falls in as filmed, frame by frame, and then cuts to the front view', () => {
    const { frames, seconds } = play(before, down(ANOMALY.rest));
    expect(seconds).toBeCloseTo(3.5, 1);
    expect([...new Set(frames)]).toEqual(Array.from({ length: SHOTS.front[0] }, (_, index) => index + 1));
  });

  it('shortens the fall only for a visitor who scrolls on past the stop', () => {
    expect(play(before, down(1.5)).seconds).toBeLessThan(1.3);
  });

  it('cuts to the exit with the first step and ends on the last frame', () => {
    const { frames } = play(front, down(ANOMALY.closes));
    expect(frames[1]).toBe(SHOTS.exit[0]);
    expect(frames.at(-1)).toBe(SHOTS.exit[1]);
  });

  it('is over when the section moves away, however fast the wheel', () => {
    const first = advanceAnomaly(front, down(ANOMALY.unpinned), TICK);
    expect(advanceAnomaly(first, down(ANOMALY.unpinned), TICK)).toBe(after);
  });

  it('comes back the same way', () => {
    const back = play(after, up(2)).frames;
    expect(back[0]).toBe(SHOTS.exit[1]);
    expect(back.at(-2)).toBe(SHOTS.exit[0]);
    expect(back.at(-1)).toBe(SHOTS.front[0]);
    const away = play(front, up(0.4)).frames;
    expect(away[1]).toBe(SHOTS.fall[1]);
    expect(away.at(-1)).toBe(1);
  });

  it('hurries to the exit and never shows the front view when the visitor has already passed it', () => {
    const { frames, seconds } = play(before + 20, down(ANOMALY.closes));
    expect(frames.some((frame) => frame >= SHOTS.front[0] && frame <= SHOTS.front[1])).toBe(false);
    expect(seconds).toBeLessThan(1.9);
    expect(play(after, up(0.4)).frames).not.toContain(SHOTS.front[0]);
  });
});

describe('anomalyView', () => {
  it('draws the camera frame, then the first line, and the second one only with the front view', () => {
    const parts = (place: number, scroll: AnomalyScroll) => {
      const { hasFrame, hasTitle, hasReply } = anomalyView(place, scroll);
      return [hasFrame, hasTitle, hasReply];
    };
    const rest = down(ANOMALY.rest);
    expect(parts(40, rest)).toEqual([false, false, false]);
    expect(parts(56, rest)).toEqual([true, false, false]);
    expect(parts(front - 1, rest)).toEqual([true, true, false]);
    expect(parts(front, rest)).toEqual([true, true, true]);
  });

  it('clears the picture just before a cut, in both directions', () => {
    for (const scroll of [down(1.8), up(0.67)]) {
      expect(anomalyGoal(scroll)).toBe('front');
      expect(anomalyView(front, scroll)).toMatchObject({ isFront: true, hasFrame: false, hasTitle: false });
    }
  });
});
