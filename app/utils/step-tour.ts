import { computed, type ComputedRef, readonly, type Ref, ref, watch } from 'vue';

/** Quiet time after the last input before the auto tour takes the panel back. */
export const TOUR_QUIET_MS = 25_000;

/** Seconds the tour rests before the first step, and after a step that sets no `hold` of its own. */
export const TOUR_LEAD = 1;
export const TOUR_HOLD = 1.5;

/** A longer gap between two ticks is a stalled or hidden page, not elapsed tour time. */
const MAX_TICK_MS = 100;

export type TourMode = 'auto' | 'manual';

/** `next` is the only step the visitor can start. */
export type TourStepStatus = 'done' | 'running' | 'next' | 'locked';

export interface TourStep<Id extends string = string> {
  id: Id;
  /** Seconds the step takes. */
  duration: number;
  /** Seconds of rest after the step. Only the auto tour waits for it. */
  hold?: number;
}

export interface TourSpan<Id extends string = string> {
  id: Id;
  start: number;
  end: number;
}

export interface TourTimeline<Id extends string = string> {
  spans: readonly TourSpan<Id>[];
  /** Seconds in one loop of the auto tour. */
  length: number;
}

/** State of the tour at one moment. A scene is drawn from this and nothing else. */
export interface TourFrame<Id extends string = string> {
  completed: number;
  running: number | null;
  /** 0 before the step, 1 after it, linear in between. */
  progress: Readonly<Record<Id, number>>;
}

export function tourTimeline<Id extends string>(steps: readonly TourStep<Id>[]): TourTimeline<Id> {
  let clock = TOUR_LEAD;

  const spans = steps.map(({ id, duration, hold = TOUR_HOLD }) => {
    const start = clock;
    const end = start + duration;
    clock = end + hold;
    return { id, start, end };
  });

  return { spans, length: clock };
}

export function tourFrame<Id extends string>({ spans }: TourTimeline<Id>, time: number): TourFrame<Id> {
  const running = spans.findIndex(({ start, end }) => time > start && time < end);
  const progress = spans.map(({ id, start, end }) => {
    const value = time >= end ? 1 : Math.max(0, (time - start) / (end - start));
    return [id, value] as const;
  });

  return {
    completed: spans.filter(({ end }) => time >= end).length,
    running: running === -1 ? null : running,
    progress: Object.fromEntries(progress) as Record<Id, number>,
  };
}

export interface StepTourOptions<Id extends string> {
  steps: readonly TourStep<Id>[];
  mode?: Ref<TourMode>;
  /** Steps jump to their end state and the tour does not play by itself. */
  reducedMotion?: Readonly<Ref<boolean>>;
  /** Only `seek` moves the time. */
  external?: Readonly<Ref<boolean>>;
  /** Milliseconds, on the clock that is passed to `tick`. */
  now?: () => number;
}

export interface StepTour<Id extends string = string> {
  timeline: TourTimeline<Id>;
  time: Readonly<Ref<number>>;
  frame: ComputedRef<TourFrame<Id>>;
  /** The step that runs now, or the last finished one. `null` before the first step. */
  current: ComputedRef<Id | null>;
  /** Index of the step the visitor can start. Equals the number of steps when none is left. */
  live: ComputedRef<number>;
  mode: Readonly<Ref<TourMode>>;
  /** True while the tour plays by itself. */
  autoplaying: ComputedRef<boolean>;
  canAutoplay: ComputedRef<boolean>;
  status: (index: number) => TourStepStatus;
  setMode: (mode: TourMode) => void;
  /** Runs the live step. A step that still runs is finished at once. After the last step it starts over. */
  next: () => void;
  restart: () => void;
  seek: (time: number) => void;
  /** The visitor did something in the panel: the auto tour stops until `TOUR_QUIET_MS` pass without input. */
  takeOver: () => void;
  /**
   * Takes over and stops the time where it is, also in the middle of a step. For panels with controls of their own,
   * which move the figure away from the timeline.
   */
  freeze: () => void;
  /** Grows each time the visitor starts a step or starts over: a panel with controls of its own drops their state. */
  runs: Readonly<Ref<number>>;
  tick: (now: number) => void;
}

/** The step tour without the browser: `useStepTour` adds the clock, the input and the remembered mode. */
export function createStepTour<Id extends string>(options: StepTourOptions<Id>): StepTour<Id> {
  const { steps, now = () => performance.now() } = options;
  const mode = options.mode ?? ref<TourMode>('auto');
  const timeline = tourTimeline(steps);

  const time = ref(0);
  const held = ref(false);
  const runs = ref(0);
  /** Where a step started by the visitor ends. */
  let target: number | null = null;
  let lastTick: number | null = null;
  let lastInput = 0;

  const frame = computed(() => tourFrame(timeline, time.value));
  const live = computed(() => {
    const { running, completed } = frame.value;
    return running === null ? completed : running + 1;
  });
  const current = computed(() => timeline.spans[live.value - 1]?.id ?? null);

  const canAutoplay = computed(() => !options.reducedMotion?.value && !options.external?.value);
  const autoplaying = computed(() => canAutoplay.value && mode.value !== 'manual' && !held.value);

  /** A step cut off by the visitor still runs to its end, so the figure never stops halfway. */
  function settle() {
    const { running } = frame.value;
    target = running === null ? null : (timeline.spans[running]?.end ?? null);
  }

  function seek(value: number) {
    target = null;
    time.value = Math.min(Math.max(value, 0), timeline.length);
  }

  function takeOver() {
    lastInput = now();
    if (autoplaying.value) {
      held.value = true;
      settle();
    }
  }

  function freeze() {
    takeOver();
    target = null;
  }

  function restart() {
    takeOver();
    runs.value += 1;
    seek(0);
  }

  function next() {
    takeOver();
    runs.value += 1;
    const span = timeline.spans[live.value];

    if (span) {
      seek(options.reducedMotion?.value ? span.end : span.start);
      target = options.reducedMotion?.value ? null : span.end;
    } else if (frame.value.running === null) {
      seek(0);
    } else {
      seek(timeline.spans.at(-1)?.end ?? 0);
    }
  }

  function setMode(value: TourMode) {
    mode.value = value;
    held.value = false;
  }

  // The mode is shared, so it can also change from another panel.
  watch(
    mode,
    () => {
      held.value = false;
      settle();
    },
    { flush: 'sync' },
  );

  function tick(at: number) {
    const elapsed = lastTick === null ? 0 : Math.min(at - lastTick, MAX_TICK_MS) / 1000;
    lastTick = at;

    if (held.value && at - lastInput >= TOUR_QUIET_MS) {
      held.value = false;
      // A step that was frozen halfway plays again from its start
      const { running } = frame.value;
      time.value = running === null ? time.value : (timeline.spans[running]?.start ?? 0);
    }

    if (autoplaying.value) {
      target = null;
      time.value = (time.value + elapsed) % timeline.length;
    } else if (target !== null) {
      const reached = options.reducedMotion?.value || time.value + elapsed >= target;
      time.value = reached ? target : time.value + elapsed;
      target = reached ? null : target;
    }
  }

  function status(index: number): TourStepStatus {
    if (index < frame.value.completed) {
      return 'done';
    }
    if (index === frame.value.running) {
      return 'running';
    }
    return index === live.value ? 'next' : 'locked';
  }

  return {
    timeline,
    time: readonly(time),
    frame,
    current,
    live,
    mode: readonly(mode),
    autoplaying,
    canAutoplay,
    status,
    setMode,
    next,
    restart,
    seek,
    takeOver,
    freeze,
    runs: readonly(runs),
    tick,
  };
}
