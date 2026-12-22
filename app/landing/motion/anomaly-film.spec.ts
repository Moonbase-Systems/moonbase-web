import { describe, expect, it } from 'vitest';

import { shareToFrame } from '../utils/film.utils';
import {
  advanceAnomaly,
  ANOMALY,
  ANOMALY_PLACES,
  anomalyGoal,
  type AnomalyScroll,
  anomalyView,
  CUT,
  cutStage,
  REPLY,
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
    expect([0, 0.5, ANOMALY.rest, 1.5, 3].map((time) => anomalyGoal(down(time)))).toEqual([
      'before',
      'fall',
      'front',
      'after',
      'after',
    ]);
    expect([3, 1.7, 0.8, 0.5, 0].map((time) => anomalyGoal(up(time)))).toEqual([
      'after',
      'front',
      'fall',
      'before',
      'before',
    ]);
  });
});

describe('advanceAnomaly', () => {
  it('falls in as filmed, frame by frame, and then cuts to the front view', () => {
    const { frames, seconds } = play(before, down(ANOMALY.rest));
    expect(seconds).toBeCloseTo(4.04, 1);
    expect([...new Set(frames)]).toEqual(Array.from({ length: SHOTS.front[0] }, (_, index) => index + 1));
  });

  it('hangs still over the first section and cuts only when nothing else is in the window', () => {
    expect(play(before, down(0.5)).frames.at(-1)).toBe(SHOTS.fall[1]);
    expect(play(ANOMALY_PLACES.fall, down(ANOMALY.alone)).frames.at(-1)).toBe(SHOTS.front[0]);
  });

  it('shortens the fall only for a visitor who scrolls on past the stop', () => {
    expect(play(before, down(ANOMALY.closes - 0.01)).seconds).toBeLessThan(1.3);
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
    const back = play(after, up(1.7)).frames;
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
    // The second line waits until the new picture has been seen
    expect(anomalyView(front, rest, REPLY - 0.1).hasReply).toBe(false);
    expect(anomalyView(front, rest, REPLY).hasReply).toBe(true);
  });

  it('takes the texts away just before a cut, in both directions', () => {
    for (const scroll of [down(1.14), up(1.03)]) {
      expect(anomalyGoal(scroll)).toBe('front');
      expect(anomalyView(front, scroll)).toMatchObject({ shot: 'front', hasTitle: false });
    }
  });

  it('films only him, not the first section', () => {
    expect(anomalyView(ANOMALY_PLACES.fall, down(0.5))).toMatchObject({ hasFrame: false, hasTitle: false });
    expect(anomalyView(ANOMALY_PLACES.fall, down(ANOMALY.alone))).toMatchObject({ hasFrame: true, hasTitle: true });
  });

  it('films the beginning of the way out', () => {
    expect(anomalyView(front + 1, down(1.2))).toMatchObject({ shot: 'exit', hasFrame: true });
    expect(anomalyView(after, down(3)).hasFrame).toBe(false);
  });
});

describe('cutStage', () => {
  it('breaks the old picture, goes dark once and lands on the new one', () => {
    expect([0, CUT.dark, CUT.lands, CUT.over, Infinity].map(cutStage)).toEqual(['breaks', 'dark', 'lands', null, null]);
  });
});
