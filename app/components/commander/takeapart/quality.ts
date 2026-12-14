/** Quality steps, best first. The panel picks one from measured frame times, never from the name of the device. */
export interface Quality {
  id: 'high' | 'medium' | 'low' | 'minimal';
  pixelRatio: number;
  /** Side of the shadow map, 0 for none. */
  shadow: number;
  outlines: boolean;
  halos: boolean;
  /** Labels move every n-th frame. */
  labelsEvery: number;
}

export const QUALITY_STEPS: readonly Quality[] = [
  { id: 'high', pixelRatio: 2, shadow: 2048, outlines: true, halos: true, labelsEvery: 1 },
  { id: 'medium', pixelRatio: 1.5, shadow: 1024, outlines: true, halos: true, labelsEvery: 1 },
  { id: 'low', pixelRatio: 1, shadow: 512, outlines: true, halos: true, labelsEvery: 2 },
  { id: 'minimal', pixelRatio: 0.75, shadow: 0, outlines: true, halos: false, labelsEvery: 2 },
];

/** A frame slower than this moves the panel one step down. */
export const SLOW_FRAME_MS = 24;

/** With the last step still slower than this, the video is the better picture. */
export const HOPELESS_FRAME_MS = 70;

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);

  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** Walks down the steps until a frame is fast enough. `measure` returns the time of one frame in milliseconds. */
export function pickQuality(measure: (quality: Quality) => number): { index: number; frameMs: number } {
  let frameMs = Infinity;

  for (const [index, quality] of QUALITY_STEPS.entries()) {
    frameMs = measure(quality);
    if (frameMs <= SLOW_FRAME_MS) {
      return { index, frameMs };
    }
  }
  return { index: QUALITY_STEPS.length - 1, frameMs };
}
