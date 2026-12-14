import { describe, expect, it } from 'vitest';
import { ref } from 'vue';

import { createStepTour, TOUR_LEAD, TOUR_QUIET_MS, tourFrame, type TourMode, tourTimeline } from './step-tour';

const STEPS = [
  { id: 'align', duration: 2, hold: 1 },
  { id: 'lock', duration: 1, hold: 0 },
  { id: 'undock', duration: 2, hold: 1 },
] as const;

function setup({ mode = 'auto', reduced = false }: { mode?: TourMode; reduced?: boolean } = {}) {
  let clock = 1000;
  const modeRef = ref<TourMode>(mode);
  const reducedMotion = ref(reduced);
  const tour = createStepTour({ steps: STEPS, mode: modeRef, reducedMotion, now: () => clock });
  tour.tick(clock);

  /** Plays `seconds` at 50 frames per second. */
  function play(seconds: number) {
    for (let frame = 0; frame < Math.round(seconds * 50); frame += 1) {
      clock += 20;
      tour.tick(clock);
    }
  }

  const statuses = () => STEPS.map((_, index) => tour.status(index));
  return { tour, play, statuses, modeRef };
}

describe('tourFrame', () => {
  const timeline = tourTimeline(STEPS);

  it('puts the steps after the lead with their rests in between', () => {
    expect(timeline.spans.map(({ start, end }) => [start - TOUR_LEAD, end - TOUR_LEAD])).toEqual([
      [0, 2],
      [3, 4],
      [4, 6],
    ]);
    expect(timeline.length).toBe(TOUR_LEAD + 7);
  });

  it('depends on the time only', () => {
    const times = Array.from({ length: 90 }, (_, index) => index / 10);
    const forward = times.map((time) => tourFrame(timeline, time));
    const backward = times.toReversed().map((time) => tourFrame(timeline, time));
    expect(backward.toReversed()).toEqual(forward);
  });

  it('is at rest at the start and at the end of a step', () => {
    expect(tourFrame(timeline, 0)).toEqual({
      completed: 0,
      running: null,
      progress: { align: 0, lock: 0, undock: 0 },
    });
    expect(tourFrame(timeline, TOUR_LEAD + 4)).toEqual({
      completed: 2,
      running: null,
      progress: { align: 1, lock: 1, undock: 0 },
    });
  });

  it('reports the progress of the running step', () => {
    expect(tourFrame(timeline, TOUR_LEAD + 0.5)).toMatchObject({ running: 0, progress: { align: 0.25, lock: 0 } });
  });
});

describe('createStepTour', () => {
  it('plays in a loop in auto mode', () => {
    const { tour, play, statuses } = setup();
    play(TOUR_LEAD + 1);
    expect(statuses()).toEqual(['running', 'next', 'locked']);
    play(5.5);
    expect(tour.time.value).toBeCloseTo(7.5);
    play(1);
    expect(tour.time.value).toBeCloseTo(0.5);
  });

  it('waits for the visitor in manual mode and opens one step at a time', () => {
    const { tour, play, statuses } = setup({ mode: 'manual' });
    play(60);
    expect(tour.time.value).toBe(0);
    expect(statuses()).toEqual(['next', 'locked', 'locked']);
    expect(tour.current.value).toBeNull();

    tour.next();
    play(1);
    expect(statuses()).toEqual(['running', 'next', 'locked']);
    expect(tour.current.value).toBe('align');
    play(30);
    expect(statuses()).toEqual(['done', 'next', 'locked']);
  });

  it('finishes a running step when the visitor goes on', () => {
    const { tour, play, statuses } = setup({ mode: 'manual' });
    tour.next();
    play(0.5);
    tour.next();
    play(0.1);
    expect(statuses()).toEqual(['done', 'running', 'next']);
  });

  it('starts over after the last step', () => {
    const { tour, play, statuses } = setup({ mode: 'manual' });
    for (let step = 0; step < STEPS.length; step += 1) {
      tour.next();
      play(3);
    }
    expect(statuses()).toEqual(['done', 'done', 'done']);
    tour.next();
    expect(tour.time.value).toBe(0);
  });

  it('hands over on input, finishes the step and returns after the quiet time', () => {
    const { tour, play, statuses } = setup();
    play(TOUR_LEAD + 1);
    tour.takeOver();
    expect(tour.autoplaying.value).toBe(false);
    play(5);
    expect(statuses()).toEqual(['done', 'next', 'locked']);

    // New input starts the quiet time again
    tour.takeOver();
    play(TOUR_QUIET_MS / 1000 - 1);
    expect(tour.autoplaying.value).toBe(false);
    play(1.1);
    expect(tour.autoplaying.value).toBe(true);
    play(1);
    expect(statuses()).toEqual(['done', 'running', 'next']);
  });

  it('freezes in the middle of a step and plays that step again on return', () => {
    const { tour, play } = setup();
    play(TOUR_LEAD + 1);
    tour.freeze();
    const { value: frozen } = tour.time;
    play(TOUR_QUIET_MS / 1000 - 1);
    expect(tour.time.value).toBe(frozen);
    play(1.1);
    expect(tour.autoplaying.value).toBe(true);
    expect(tour.time.value).toBeLessThan(frozen);
    expect(tour.frame.value.completed).toBe(0);
  });

  it('counts the steps started by the visitor, not those of the auto tour', () => {
    const { tour, play } = setup();
    play(5);
    expect(tour.runs.value).toBe(0);
    tour.next();
    tour.restart();
    expect(tour.runs.value).toBe(2);
  });

  it('does not return to auto when the visitor chose manual', () => {
    const { tour, play } = setup();
    play(TOUR_LEAD + 1);
    tour.setMode('manual');
    play(60);
    expect(tour.autoplaying.value).toBe(false);
    expect(tour.frame.value).toMatchObject({ completed: 1, running: null });
  });

  it('follows a mode change made in another panel', () => {
    const { tour, play, modeRef } = setup({ mode: 'manual' });
    modeRef.value = 'auto';
    play(TOUR_LEAD + 1);
    expect(tour.frame.value.running).toBe(0);
  });

  it('resumes at once when the visitor picks auto again', () => {
    const { tour } = setup();
    tour.takeOver();
    tour.setMode('auto');
    expect(tour.autoplaying.value).toBe(true);
  });

  it('jumps to the end of a step with reduced motion and never plays by itself', () => {
    const { tour, play, statuses } = setup({ reduced: true });
    play(60);
    expect(tour.time.value).toBe(0);
    tour.next();
    expect(statuses()).toEqual(['done', 'next', 'locked']);
  });

  it('does not count the time of a stalled page', () => {
    const { tour } = setup();
    tour.tick(60_000);
    expect(tour.time.value).toBeLessThanOrEqual(0.1);
  });
});
