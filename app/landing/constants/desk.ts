/* The 3D model of the Commander: its camera, and where its controls are on the picture. */

/** The camera sees a picture of 1552×860, and the page shows this window of it. */
export const DESK_VIEW = {
  full: { width: 1552, height: 860 },
  window: { x: 230, y: 150, width: 1080, height: 590 },
  fov: 23,
  position: [0.3087, 0.7203, 0.8232],
  target: [0.004, -0.004, 0.012],
} as const;

/** Half of the way of a fader, in millimetres. */
export const DESK_FADER_REACH = 40;

export const DESK_FADERS = ['0-channel/fader-cap', '1-channel/fader-cap', '2-master/fader-cap'] as const;
export const DESK_KEYS = Array.from({ length: 9 }, (_, index) => `4-deck/screenkey-${index + 1}`);

type Point = readonly [number, number];

/** Where the middle of each cap is at 0 and at 100, in percent of the picture. */
export const DESK_FADER_LINES: readonly (readonly [Point, Point])[] = [
  [
    [9.71, 39.71],
    [16.33, 25.58],
  ],
  [
    [15.87, 42.53],
    [22.25, 28.13],
  ],
  [
    [23.74, 46.13],
    [29.81, 31.38],
  ],
];

/** The top of every key: far left, near left, far right, near right. */
export const DESK_KEY_CORNERS: readonly (readonly Point[])[] = [
  [
    [69.94, 48.72],
    [68.12, 55.89],
    [74.47, 50.67],
    [72.74, 57.93],
  ],
  [
    [76.24, 51.43],
    [74.56, 58.73],
    [80.86, 53.42],
    [79.27, 60.82],
  ],
  [
    [82.66, 54.19],
    [81.12, 61.63],
    [87.36, 56.22],
    [85.92, 63.75],
  ],
  [
    [68.07, 56.05],
    [66.16, 63.58],
    [72.7, 58.1],
    [70.89, 65.73],
  ],
  [
    [74.52, 58.9],
    [72.74, 66.57],
    [79.23, 60.99],
    [77.56, 68.76],
  ],
  [
    [81.08, 61.8],
    [79.45, 69.62],
    [85.88, 63.93],
    [84.37, 71.85],
  ],
  [
    [66.12, 63.76],
    [64.1, 71.67],
    [70.85, 65.91],
    [68.94, 73.93],
  ],
  [
    [72.7, 66.75],
    [70.84, 74.82],
    [77.53, 68.94],
    [75.77, 77.12],
  ],
  [
    [79.42, 69.8],
    [77.7, 78.03],
    [84.33, 72.04],
    [82.74, 80.38],
  ],
];
