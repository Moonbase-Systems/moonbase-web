/**
 * The scripted tour: which state each step shows, what the labels point at, and the pose at any moment of a step.
 */
import type { ModuleId } from '../../../data/commander';
import type { Vec3 } from './model';
import { mixPose, type Pose, poseOf, smooth, type TakeApartState, type Viewport } from './pose';

export interface Callout {
  /** Key under `takeapart.parts` in the locale files. */
  key: string;
  /** Part id in `scene.json`. */
  part: string;
  /** Point on the box of the part, 0 to 1 on each axis. */
  at: Vec3;
  side: 'left' | 'right';
}

export const STEP_IDS = ['layers', 'core', 'channel', 'bay', 'deck', 'encoder-deck', 'joint', 'ports', 'row'] as const;

export type StepId = (typeof STEP_IDS)[number];

export interface DirectorStep {
  id: StepId;
  /** Seconds of movement. */
  duration: number;
  /** Seconds of rest before the next step, in the automatic tour. */
  hold: number;
  state: TakeApartState;
}

const state = (patch: Partial<TakeApartState>): TakeApartState => ({
  module: null,
  explode: 0,
  lit: true,
  view: 'hero',
  ...patch,
});

/** Before the first step and after the last one, so the automatic tour loops without a jump. */
export const START_STATE = state({});

export const STEPS: readonly DirectorStep[] = [
  { id: 'layers', duration: 3, hold: 4, state: state({ explode: 1 }) },
  { id: 'core', duration: 4, hold: 5, state: state({ module: 'core', explode: 1 }) },
  { id: 'channel', duration: 4, hold: 5, state: state({ module: 'channel', explode: 1 }) },
  { id: 'bay', duration: 4, hold: 4, state: state({ module: 'bay' }) },
  { id: 'deck', duration: 4, hold: 5, state: state({ module: 'deck', explode: 1 }) },
  { id: 'encoder-deck', duration: 4, hold: 5, state: state({ module: 'encoder-deck', explode: 1 }) },
  { id: 'joint', duration: 4, hold: 5, state: state({ view: 'joint' }) },
  { id: 'ports', duration: 3, hold: 4, state: state({ view: 'rear' }) },
  { id: 'row', duration: 3, hold: 2, state: START_STATE },
];

const callout = (side: Callout['side'], key: string, part: string, at: Vec3): Callout => ({ key, part, at, side });

const LEFT: Vec3 = [0, 0.6, 0.5];
const RIGHT: Vec3 = [1, 0.4, 0.5];

const MODULE_CALLOUTS: Readonly<Record<ModuleId, readonly Callout[]>> = {
  core: [
    callout('right', 'screen', '3-core/screen-7b', RIGHT),
    callout('left', 'chocKeys', '3-core/keycap-1', LEFT),
    callout('right', 'lid', '3-core/lid', [1, 0.4, 0.8]),
    callout('left', 'speaker', '3-core/speaker', LEFT),
    callout('left', 'coreBoard', '3-core/board-core', LEFT),
    callout('right', 'floor', '3-core/floor', [1, 0.4, 0.1]),
  ],
  master: [
    callout('left', 'knobsMaster', '2-master/knob-1', LEFT),
    callout('right', 'fader', '2-master/fader', RIGHT),
    callout('right', 'lid', '2-master/lid', [1, 0.3, 0.7]),
    callout('left', 'ring', '2-master/board-ring-1', LEFT),
    callout('right', 'encoderBoard', '2-master/board-encoders', [1, 0.3, 0.1]),
    callout('left', 'carrier', '2-master/board-carrier', [0, 0.6, 0.1]),
    callout('right', 'lock', '2-master/lock-bar', [1, 0.2, 0.5]),
  ],
  channel: [
    callout('left', 'knobsChannel', '0-channel/knob-1', LEFT),
    callout('right', 'fader', '0-channel/fader', RIGHT),
    callout('right', 'lid', '0-channel/lid', [1, 0.3, 0.7]),
    callout('left', 'ring', '0-channel/board-ring-1', LEFT),
    callout('right', 'encoderBoard', '0-channel/board-encoders', [1, 0.3, 0.1]),
    callout('left', 'carrier', '0-channel/board-carrier', [0, 0.6, 0.1]),
    callout('right', 'lock', '0-channel/lock-bar', [1, 0.2, 0.5]),
  ],
  bay: [
    callout('left', 'insertEncoderDeck', '4-encoder-deck/lid', [0, 0.7, 0.5]),
    callout('right', 'insertDeck', '4-deck/lid', [1, 0.3, 0.5]),
    callout('right', 'latch', '4-bay/latch-slider-r0', [1, 0.1, 0.5]),
    callout('left', 'bayContacts', '4-bay/contact-collar-1', [0, 0.5, 1]),
  ],
  deck: [
    callout('left', 'screenKeys', '4-deck/screenkey-4', LEFT),
    callout('right', 'lid', '4-deck/lid', [1, 0.3, 0.6]),
    callout('right', 'keyPlate', '4-deck/key-plate', [1, 0.3, 0.05]),
    callout('left', 'deckBoard', '4-deck/board-deck', [0, 0.6, 0.3]),
    callout('right', 'battery', '4-deck/battery', RIGHT),
    callout('left', 'floor', '4-deck/floor', [0, 0.6, 0.3]),
  ],
  'encoder-deck': [
    callout('left', 'knobsChannel', '4-encoder-deck/knob-3', LEFT),
    callout('right', 'chocKeysDeck', '4-encoder-deck/keycap-3', [1, 0.5, 0.5]),
    callout('right', 'lid', '4-encoder-deck/lid', [1, 0.3, 0.6]),
    callout('left', 'ring', '4-encoder-deck/board-ring-3', LEFT),
    callout('right', 'encoderBoard', '4-encoder-deck/board-encoders', [1, 0.3, 0.1]),
    callout('left', 'panelBoard', '4-encoder-deck/board-panel', [0, 0.6, 0.5]),
  ],
};

const ROW_CALLOUTS: readonly Callout[] = [
  callout('left', 'channel', '0-channel/lid', [0.5, 1, 1]),
  callout('left', 'master', '2-master/lid', [0.5, 1, 1]),
  callout('right', 'encoder-deck', '4-encoder-deck/lid', [0.9, 0.9, 1]),
  callout('right', 'deck', '4-deck/lid', [1, 0.2, 1]),
  callout('right', 'core', '3-core/lid', [0.5, 0, 0.3]),
  callout('right', 'bay', '4-bay/floor', [0.6, 0, 0.3]),
];

const REAR_CALLOUTS: readonly Callout[] = [
  callout('left', 'usbPower', '3-core/board-core', [0.617, 1, 0.5]),
  callout('right', 'usbData', '3-core/board-core', [0.379, 1, 0.5]),
];

const JOINT_CALLOUTS: readonly Callout[] = [
  callout('right', 'pogo', '2-master/board-carrier', [1, 0.87, 0.8]),
  callout('right', 'tongues', '2-master/lock-block-3', [1, 0.5, 0.6]),
];

export function calloutsOf({ module, view, explode }: TakeApartState): readonly Callout[] {
  if (view === 'joint') {
    return JOINT_CALLOUTS;
  }
  if (module) {
    // A closed module has nothing inside to point at, a bay shows its inserts either way
    return explode > 0.6 || module === 'bay' ? MODULE_CALLOUTS[module] : [];
  }
  return view === 'rear' && explode < 0.1 ? REAR_CALLOUTS : view === 'rear' ? [] : ROW_CALLOUTS;
}

export interface Shot {
  pose: Pose;
  /** Labels on screen, with their strength. */
  callouts: readonly Callout[];
  labels: number;
  /** The part that the tour talks about now. */
  active: string | null;
  state: TakeApartState;
}

/** A slow sway keeps the light moving over the edges. A function of time, so any moment can be drawn alone. */
function sway(time: number, length: number): number {
  // A whole number of swings in one loop of the tour
  const swings = Math.max(1, Math.round(length / 18));

  return 2.5 * Math.sin((time / length) * swings * 2 * Math.PI);
}

/** Picture between a pose and a state; `progress` runs from 0 to 1. */
export function transitionShot(from: Pose, to: TakeApartState, progress: number, viewport: Viewport): Shot {
  return {
    pose: mixPose(from, poseOf(to, viewport), progress),
    callouts: calloutsOf(to),
    labels: smooth((progress - 0.82) / 0.18),
    active: null,
    state: to,
  };
}

export interface TourMoment {
  /** Step that runs or ran last, null before the first one. */
  step: StepId | null;
  /** 0 to 1 in the movement of that step. */
  progress: number;
  /** Seconds since that step ended. */
  rest: number;
  /** Seconds of the whole tour, and the length of one loop. */
  time: number;
  length: number;
}

export function tourShot({ step, progress, rest, time, length }: TourMoment, viewport: Viewport): Shot {
  const index = STEPS.findIndex(({ id }) => id === step);
  const before = index > 0 ? STEPS[index - 1]!.state : START_STATE;
  const shot = transitionShot(
    poseOf(before, viewport),
    STEPS[index]?.state ?? START_STATE,
    index < 0 ? 1 : progress,
    viewport,
  );
  const { camera } = shot.pose;
  // The rest is shared out between the labels, one after another
  const turn = Math.floor((rest / (STEPS[index]?.hold ?? 1)) * shot.callouts.length);

  return {
    ...shot,
    active: progress >= 1 && index >= 0 ? (shot.callouts[turn]?.part ?? null) : null,
    pose: { ...shot.pose, camera: { ...camera, azimuth: camera.azimuth + sway(time, length) } },
  };
}
