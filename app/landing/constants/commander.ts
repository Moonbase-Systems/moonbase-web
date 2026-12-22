/* The simulated desk of the Commander section. */

/** The moves the faders make by themselves: which one, and where to. */
export const COMMANDER_STEPS: readonly (readonly [number, number])[] = [
  [0, 34],
  [2, 62],
  [1, 74],
  [0, 88],
  [1, 20],
  [2, 80],
];
export const COMMANDER_INTERVAL_MS = 2200;

export const COMMANDER_CHANNELS = ['mic', 'guest', 'master'] as const;
export const COMMANDER_LEVELS: readonly number[] = [72, 38, 80];

export const COMMANDER_SCENES = ['camera1', 'camera2', 'camera3', 'wide', 'graphic', 'card'] as const;
export const COMMANDER_SWITCHES = ['mic', 'media', 'pause'] as const;
export const COMMANDER_START_SCENE = 1;
