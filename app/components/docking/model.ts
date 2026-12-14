import { ROW_CONNECTOR, ROW_GAP, ROW_LOCK } from '~/data/commander';
import type { TourFrame, TourStep } from '~/utils/step-tour';

export const DOCKING_STEPS = [
  { id: 'align', duration: 1.6 },
  { id: 'lower', duration: 1.6, hold: 1 },
  { id: 'draw', duration: 2.6 },
  { id: 'contact', duration: 2 },
  { id: 'bus', duration: 4.5, hold: 2.5 },
  { id: 'undock', duration: 3.6 },
] as const satisfies readonly TourStep[];

export type DockingStep = (typeof DOCKING_STEPS)[number]['id'];

/** How far the connection between the modules has come. */
export type BusState = 'off' | 'power' | 'token' | 'reply' | 'ready';

/** Everything the figure, the values under it and the labels show. Millimetres. */
export interface DockingState {
  /** Height of the arriving module above its place on the desk. */
  lift: number;
  /** Distance of the arriving module from its final place, sideways. */
  offset: number;
  /** Distance between the walls. */
  gap: number;
  /** Slider: 0 locked, `ROW_LOCK.stroke` open. */
  slider: number;
  /** How far the tongues stand out of their locked place. */
  tongue: number;
  /** Visible length of the spring pins in front of their face. */
  pins: number;
  contacts: number;
  bus: BusState;
  /** 0 to 1, how far each signal has come from one module to the other. */
  signals: { power: number; token: number; request: number; reply: number };
}

/** Not dimensions of the product: where the arriving module waits before the first step. */
const WAITING = { lift: 24, offset: 9 };

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const ease = (value: number) => value * value * (3 - 2 * value);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
/** Progress inside a part of a step, eased. */
const part = (progress: number, from: number, to: number) => ease(clamp((progress - from) / (to - from)));

const RAMP_LENGTH = ROW_LOCK.pull / Math.tan((ROW_LOCK.rampAngle * Math.PI) / 180);

/** Tongue position for a slider position: a dwell, the ramp, a dwell. */
export function tongueTravel(slider: number): number {
  return ROW_LOCK.pull * clamp((slider - ROW_LOCK.dwell) / RAMP_LENGTH);
}

function sliderAt(tongue: number): number {
  return ROW_LOCK.dwell + (tongue / ROW_LOCK.pull) * RAMP_LENGTH;
}

/** Slider position at which the spring pins touch the other module. */
export const SLIDER_AT_CONTACT = sliderAt(ROW_CONNECTOR.pinReach);

export function dockingState({ progress }: TourFrame<DockingStep>): DockingState {
  const { stroke, draw, groove } = ROW_LOCK;
  const release = part(progress.undock, 0, 0.45);
  const raise = part(progress.undock, 0.5, 0.85);
  const leave = part(progress.undock, 0.8, 1);

  const closing = mix(mix(stroke, SLIDER_AT_CONTACT, ease(progress.draw)), 0, ease(progress.contact));
  const slider = mix(closing, stroke, release);
  const tongue = tongueTravel(slider);

  const lift = progress.undock > 0 ? mix(0, WAITING.lift, raise) : mix(WAITING.lift, 0, ease(progress.lower));

  let offset: number;
  if (progress.undock > 0) {
    // The heads reach the bottom of the grooves and push the module away. The last bit is done by hand.
    const pushed = Math.max(0, tongue - groove.slack);
    offset = mix(Math.max(pushed, mix(0, draw, part(progress.undock, 0.45, 0.5))), WAITING.offset, leave);
  } else {
    // The heads first take up their play, then they pull the module.
    offset = progress.align < 1 ? mix(WAITING.offset, draw, ease(progress.align)) : Math.min(draw, tongue);
  }

  const touching = lift === 0 && offset < ROW_CONNECTOR.pinReach;
  const signals = {
    power: touching ? part(progress.bus, 0, 0.2) : 0,
    token: touching ? part(progress.bus, 0.25, 0.4) : 0,
    request: touching ? part(progress.bus, 0.45, 0.6) : 0,
    reply: touching ? part(progress.bus, 0.65, 0.8) : 0,
  };

  return {
    lift,
    offset,
    gap: ROW_GAP + offset,
    slider,
    tongue,
    pins: lift === 0 ? Math.min(ROW_CONNECTOR.pinReach, offset) : ROW_CONNECTOR.pinReach,
    contacts: touching ? ROW_CONNECTOR.pins.length : 0,
    bus: busState(signals),
    signals,
  };
}

function busState({ power, token, request, reply }: DockingState['signals']): BusState {
  if (reply === 1) {
    return 'ready';
  }
  if (request > 0) {
    return 'reply';
  }
  if (token > 0) {
    return 'token';
  }
  return power > 0 ? 'power' : 'off';
}
