import { COMMANDER_SCENES, COMMANDER_STEPS } from '../constants/commander';

export const setLevel = (levels: readonly number[], index: number, value: number): number[] =>
  levels.map((level, channel) => (channel === index ? value : level));

/** The levels after the self-moving step of this number. */
export const applyStep = (levels: readonly number[], step: number): number[] => {
  const [index, value] = COMMANDER_STEPS[step % COMMANDER_STEPS.length]!;
  return setLevel(levels, index, value);
};

export type DeskState = { scene: number; switches: boolean[] };

/** What the last key did, for the line that reads it out. */
export type DeskEvent = { kind: 'scene'; index: number } | { kind: 'switch'; index: number; on: boolean };

/** The first six of the nine keys choose a scene, the last three are switches. */
export const pressKey = (desk: DeskState, key: number): { desk: DeskState; event: DeskEvent } => {
  if (key < COMMANDER_SCENES.length) {
    return { desk: { ...desk, scene: key }, event: { kind: 'scene', index: key } };
  }
  const index = key - COMMANDER_SCENES.length;
  const on = !desk.switches[index];
  const switches = desk.switches.map((value, position) => (position === index ? on : value));
  return { desk: { ...desk, switches }, event: { kind: 'switch', index, on } };
};
