import type { Point } from '../motion/flight';

/**
 * What flies behind the texts of the front page, and where. A flight belongs to a section and follows the scroll past
 * it. Its way lies in the free places beside the headings: `x` is a share of the width of the window, `y` is in pixels
 * from the top of the section, of a window 1440 wide.
 */
export type SkyFlight = {
  section: string;
  /** The top of the section, as a share of the height of the window, at the start and at the end of the way. */
  from: number;
  to: number;
  way: readonly Point[];
  /** Pixels at the start, in the middle and at the end: a thing that comes nearer grows. */
  size: readonly [number, number, number];
  /** How far it strays from the way by itself, in pixels, and in how many seconds. */
  drift: { reach: Point; periods: readonly [number, number] };
};

export const SATELLITE_FLIGHT: SkyFlight = {
  section: 'system',
  from: 1.02,
  to: -0.34,
  way: [
    [1.12, 40],
    [0.97, 215],
    [0.79, 165],
    [0.695, 105],
    [0.64, -110],
  ],
  size: [210, 330, 235],
  drift: { reach: [46, 22], periods: [7.5, 5.5] },
};

export const ASTEROID_FLIGHT: SkyFlight = {
  section: 'commander',
  from: 1.05,
  to: -0.28,
  way: [
    [0.3, -60],
    [0.52, 5],
    [0.76, 25],
    [0.94, -5],
    [1.14, -70],
  ],
  size: [150, 250, 215],
  drift: { reach: [44, 20], periods: [10, 7] },
};

/** Small rocks that cross a corner. One flight may have several of them, a little apart. */
export type SkyFlyby = SkyFlight & { rocks: readonly { behind: number; aside: number; size: number }[] };

export const FLYBYS: readonly SkyFlyby[] = [
  {
    section: 'dlaczego',
    from: 0.82,
    to: -0.12,
    way: [
      [1.08, 40],
      [0.86, 150],
      [0.72, 200],
      [0.56, -120],
    ],
    size: [70, 104, 60],
    drift: { reach: [16, 10], periods: [8, 5.5] },
    rocks: [{ behind: 0, aside: 0, size: 1 }],
  },
  {
    section: 'dzwiek',
    from: 0.8,
    to: -0.1,
    way: [
      [-0.08, -34],
      [0.3, -14],
      [0.72, 70],
      [1.1, 205],
    ],
    size: [48, 76, 92],
    drift: { reach: [12, 9], periods: [7, 5] },
    rocks: [
      { behind: 0, aside: 0, size: 1 },
      { behind: 0.08, aside: 42, size: 0.52 },
    ],
  },
  {
    section: 'awarie',
    from: 0.8,
    to: -0.1,
    way: [
      [1.09, 210],
      [0.9, 130],
      [0.76, 90],
      [0.62, -150],
    ],
    size: [84, 66, 44],
    drift: { reach: [14, 9], periods: [9, 6] },
    rocks: [
      { behind: 0, aside: 0, size: 1 },
      { behind: 0.13, aside: 50, size: 0.4 },
    ],
  },
];

/** The car hangs in the empty right side of the questions. */
export const CAR_PLACE = {
  section: 'pytania',
  x: 0.755,
  y: 330,
  /** It comes when this part of the window has the middle of its place. */
  window: [0.3, 0.66] as const,
  /** It may come again once its place is this many windows away. */
  away: 1.6,
};
