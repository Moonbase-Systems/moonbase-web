export type DirectorReason = 'flower' | 'close' | 'silence' | 'covered' | 'faceless';

export type DirectorStep = {
  /** The camera on the air, from 0. */
  camera: number;
  /** Score of every camera, in hundredths. */
  scores: readonly number[];
  reason: DirectorReason;
};

export const DIRECTOR_STEPS: readonly DirectorStep[] = [
  { camera: 1, scores: [31, 92, 48, 40, 55], reason: 'flower' },
  { camera: 4, scores: [30, 61, 46, 38, 88], reason: 'close' },
  { camera: 0, scores: [84, 40, 52, 45, 38], reason: 'silence' },
  { camera: 3, scores: [47, 12, 58, 90, 44], reason: 'covered' },
  { camera: 2, scores: [50, 44, 86, 41, 39], reason: 'faceless' },
];

/** Where each shot waits while another camera is on the air, so it flies in from its own side. */
export const DIRECTOR_AWAY: readonly string[] = [
  'translate(-9%, 0) scale(1.15)',
  'translate(9%, 0) scale(1.15) rotate(2deg)',
  'translate(0, 12%) scale(1.2)',
  'translate(0, -12%) scale(1.2)',
  'scale(1.5) rotate(-4deg)',
];

export const DIRECTOR_INTERVAL_MS = 3600;
/** How many turns of the automation a camera chosen by hand keeps the air. */
export const DIRECTOR_HOLD = 1;
