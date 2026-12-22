import { DIRECTOR_HOLD, DIRECTOR_STEPS } from '../constants/director';

export type DirectorState = {
  step: number;
  /** The camera chosen by hand, or `null` while the automation decides. */
  manual: number | null;
  hold: number;
};

export const DIRECTOR_START: DirectorState = { step: 0, manual: null, hold: 0 };

/** One turn of the automation. A choice by hand stands for a while first. */
export const advanceDirector = (state: DirectorState): DirectorState =>
  state.manual !== null && state.hold > 0
    ? { ...state, hold: state.hold - 1 }
    : { step: (state.step + 1) % DIRECTOR_STEPS.length, manual: null, hold: 0 };

export const pickCamera = (state: DirectorState, camera: number): DirectorState => ({
  ...state,
  manual: camera,
  hold: DIRECTOR_HOLD,
});

export const cameraOnAir = ({ step, manual }: DirectorState): number => manual ?? DIRECTOR_STEPS[step]!.camera;
