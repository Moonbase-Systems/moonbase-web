import { describe, expect, it } from 'vitest';

import { shareToFrame } from '../utils/film.utils';
import {
  advanceAnomaly,
  ANOMALY,
  ANOMALY_PLACES,
  anomalyTarget,
  anomalyView,
  CUT,
  cutStage,
  REPLY,
  SHOTS,
} from './anomaly-film';

const TICK = 1 / 60;
const FRAMES = SHOTS.exit[1];
const { before, fall, front, exit, after } = ANOMALY_PLACES;
const { opens, rest, closes, passed } = ANOMALY;
const frameOf = (place: number, time: number) => 1 + shareToFrame(anomalyView(place, time).share, FRAMES);

/** Lets the picture follow a scroll that rests at `time`: the frames that were shown, and how long it took. */
const play = (from: number, time: number) => {
  const frames = [frameOf(from, time)];
  let place = from;
  let ticks = 0;
  while (place !== anomalyTarget(time) && ticks < 1000) {
    place = advanceAnomaly(place, time, TICK);
    frames.push(frameOf(place, time));
    ticks += 1;
  }
  return { place, frames, seconds: ticks * TICK };
};

describe('anomalyTarget', () => {
  it('leads the fall and the way out with the scroll and stands at the helmet between them', () => {
    expect([0, opens, ANOMALY.front, rest, closes, passed, ANOMALY.length].map(anomalyTarget)).toEqual([
      before,
      before,
      front,
      front,
      exit,
      after,
      after,
    ]);
    expect(anomalyTarget((opens + ANOMALY.front) / 2)).toBeCloseTo(fall / 2);
    expect(anomalyTarget((closes + passed) / 2)).toBeCloseTo((exit + after) / 2);
  });
});

describe('advanceAnomaly', () => {
  it('stops where the scroll stops, soon after it, in both directions', () => {
    for (const [from, time] of [
      [before, 0.8],
      [fall, 0.6],
      [exit, 1.9],
      [after, 1.7],
    ] as const) {
      const { place, seconds } = play(from, time);
      expect(place).toBe(anomalyTarget(time));
      expect(seconds).toBeLessThan(0.4);
    }
  });

  it('shows every frame of the fall and of the way out to a visitor who scrolls slowly', () => {
    const frames = new Set<number>();
    let place: number = before;
    for (let time = 0; time < passed + 0.1; time += 0.002) {
      place = advanceAnomaly(place, time, TICK);
      frames.add(frameOf(place, time));
    }
    for (const [first, last] of [SHOTS.fall, SHOTS.exit]) {
      for (let frame = first; frame <= last; frame += 1) expect(frames).toContain(frame);
    }
  });

  it('cuts to the helmet from both sides without a wait', () => {
    expect(play(fall, rest).frames.at(-1)).toBe(SHOTS.front[0]);
    expect(play(fall, rest).seconds).toBeLessThan(0.3);
    const back = play(after, rest).frames;
    expect(back.at(-2)).toBeGreaterThanOrEqual(SHOTS.exit[0]);
    expect(back.at(-1)).toBe(SHOTS.front[0]);
  });

  it('leaves the helmet with the first step', () => {
    expect(frameOf(advanceAnomaly(front, closes, TICK), closes)).toBe(SHOTS.exit[0]);
    expect(frameOf(advanceAnomaly(front, 1.2, TICK), 1.2)).toBe(SHOTS.fall[1]);
  });

  it('never shows the helmet to a visitor who has already passed it', () => {
    const isFront = (frame: number) => frame >= SHOTS.front[0] && frame <= SHOTS.front[1];
    expect(play(before + 20, passed).frames.some(isFront)).toBe(false);
    expect(play(after, 0.4).frames.some(isFront)).toBe(false);
  });
});

describe('anomalyView', () => {
  it('draws the camera frame, then the first line, and the second one only with the helmet', () => {
    const parts = (place: number, time: number) => {
      const { hasFrame, hasTitle, hasReply } = anomalyView(place, time);
      return [hasFrame, hasTitle, hasReply];
    };
    expect(parts(40, 1)).toEqual([false, false, false]);
    expect(parts(56, 1)).toEqual([true, false, false]);
    expect(parts(front - 1, 1.2)).toEqual([true, true, false]);
    expect(parts(front, rest)).toEqual([true, true, true]);
    // The second line waits until the new picture has been seen
    expect(anomalyView(front, rest, REPLY - 0.1).hasReply).toBe(false);
    expect(anomalyView(front, rest, REPLY).hasReply).toBe(true);
  });

  it('takes the texts away just before the cut to the way out', () => {
    expect(anomalyTarget(1.528)).toBe(front);
    expect(anomalyView(front, 1.528)).toMatchObject({ shot: 'front', hasTitle: false, hasReply: false });
  });

  it('films only him, not the first section', () => {
    expect(anomalyView(fall, 0.9)).toMatchObject({ hasFrame: false, hasTitle: false });
    expect(anomalyView(fall, ANOMALY.alone)).toMatchObject({ hasFrame: true, hasTitle: true });
  });

  it('films the beginning of the way out', () => {
    expect(anomalyView(exit, closes)).toMatchObject({ shot: 'exit', hasFrame: true });
    expect(anomalyView(after, passed)).toMatchObject({ hasFrame: false, isIdle: true });
  });
});

describe('cutStage', () => {
  it('breaks the old picture, goes dark once and lands on the new one', () => {
    expect([0, CUT.dark, CUT.lands, CUT.over, Infinity].map(cutStage)).toEqual(['breaks', 'dark', 'lands', null, null]);
  });
});
