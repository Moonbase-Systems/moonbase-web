import { MODULES, ROW_CONNECTOR, ROW_GAP, ROW_LOCK } from '~/data/commander';

/**
 * Plan of the joint, seen from above and cut at the height of the tongues. The drawing is turned so that the front of
 * the modules is on the left: x runs from the front to the rear, y from the module with the lock to its neighbour.
 * y = 0 is the outer face of the wall with the lock. Millimetres.
 *
 * The parts inside the wall come from `cad/model/build.py` (`dovetails`, `lock_slot_path`, `pogo`).
 */
export type Point = readonly [x: number, y: number];

export const WALL = 2;
/** How much of each module the plan shows. */
export const EDGE = 16;

const BLOCK_DEPTH = 2.5;
const BAR = { width: 3, start: 1.5, pastLastTongue: 5 };
const PIN_RADIUS = 0.6;
const SLOT_CLEARANCE = 0.15;
const SLOT_WALL = 0.5;
/** The outer wall is milled out behind the bar, so the slot sits closer to the face. */
const WALL_CHANNEL = 0.8;
const SLIDER = { past: 4, window: 0.3 };
const EAR = { length: 37, depth: 1, behindFace: 2 };
const MAGNET = { width: 3, spacing: 26.8 };

const { depth: DEPTH } = MODULES.core.size;
const { tongues, head, groove, pull, stroke, dwell, rampAngle } = ROW_LOCK;
const { position, body, protrusion, pitch, pins } = ROW_CONNECTOR;

export const SLOT_RADIUS = PIN_RADIUS + SLOT_CLEARANCE;
export const SLOT_PAD_RADIUS = SLOT_RADIUS + SLOT_WALL;

type Tongue = (typeof tongues)[number];

export const path = (points: readonly Point[], closed = true) =>
  `M${points.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L')}${closed ? 'Z' : ''}`;

const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

const CONNECTOR_WINDOW = {
  start: position - body.length / 2 - 0.3,
  end: position + body.length / 2 + 0.3,
};

/** Walls of the module with the lock, one shape between two openings. */
export function lockWalls(): Point[][] {
  const openings = [
    ...tongues.map(({ position: x, width }) => {
      const half = width / 2 - head.flare + 0.2;
      return { start: x - half, end: x + half };
    }),
    CONNECTOR_WINDOW,
  ];
  const starts = [WALL, ...openings.map(({ end }) => end)];
  const ends = [...openings.map(({ start }) => start), DEPTH - WALL];

  const side = starts.map((start, index) => rect(start, -WALL, ends[index] ?? DEPTH, 0));
  const windowInner = -(WALL + BAR.width + SLIDER.past + SLIDER.window);

  return [
    // Front wall on both sides of the slider
    rect(0, -EDGE, WALL, windowInner),
    rect(0, -(WALL - WALL_CHANNEL), WALL, 0),
    ...side,
    rect(DEPTH - WALL, -EDGE, DEPTH, 0),
  ];
}

/** Walls of the neighbour with its grooves, `y = 0` at its outer face. */
export function grooveWalls(): Point[][] {
  const bottom = head.depth + groove.slack;
  const back = bottom + groove.backWall;

  const faces: Point[] = [];
  const inner: Point[] = [];
  for (const { position: x, width } of tongues) {
    const mouth = width / 2 - head.flare;
    const wide = width / 2 + groove.sideClearance;
    const shoulder = ((wide - mouth) * head.depth) / head.flare;
    const boss = width / 2 + 2.15;
    faces.push(
      [x - mouth, 0],
      [x - wide, shoulder],
      [x - wide, bottom],
      [x + wide, bottom],
      [x + wide, shoulder],
      [x + mouth, 0],
    );
    inner.push([x - boss, WALL], [x - boss, back], [x + boss, back], [x + boss, WALL]);
  }

  return [
    [
      [0, 0],
      ...faces,
      [CONNECTOR_WINDOW.start, 0],
      [CONNECTOR_WINDOW.start, WALL],
      ...inner.toReversed(),
      [WALL, WALL],
      [WALL, EDGE],
      [0, EDGE],
    ],
    [
      [CONNECTOR_WINDOW.end, 0],
      [DEPTH, 0],
      [DEPTH, EDGE],
      [DEPTH - WALL, EDGE],
      [DEPTH - WALL, WALL],
      [CONNECTOR_WINDOW.end, WALL],
    ],
  ];
}

/** Tongue with its block behind the wall, in the locked place. */
export function tongueShape({ position: x, width }: Tongue): Point[] {
  const half = width / 2;
  const neck = half - head.flare - head.shoulder;
  const shoulder = half - head.flare + (head.shoulder * head.flare) / head.depth;
  const blockHalf = half + 1;
  const blockFace = -(WALL + pull);
  const tip = ROW_GAP + head.depth;
  const step = ROW_GAP + head.shoulder;

  const right: Point[] = [
    [x + half, tip],
    [x + shoulder, step],
    [x + neck, step],
    [x + neck, blockFace],
    [x + blockHalf, blockFace],
    [x + blockHalf, blockFace - BLOCK_DEPTH],
  ];
  return [...right, ...right.toReversed().map(([px, py]): Point => [2 * x - px, py])];
}

const LOCKED_PIN_Y = -(WALL + SLOT_WALL + SLOT_RADIUS + pull - WALL_CHANNEL);

/** Pin under the block. It stands in the slot of the bar and moves with the tongue. */
export function tonguePin({ position: x, width }: Tongue): Point {
  return [x - width / 2 - 1 + PIN_RADIUS + 0.1, LOCKED_PIN_Y];
}

/** Middle line of the slot in the bar, for a locked slider. */
export function slotLine(tongue: Tongue): Point[] {
  const [x, y] = tonguePin(tongue);
  const ramp = pull / Math.tan((rampAngle * Math.PI) / 180);
  return [
    [x, y],
    [x + dwell, y],
    [x + dwell + ramp, y + pull],
    [x + stroke, y + pull],
  ];
}

export { PIN_RADIUS };

export const barShape = rect(
  BAR.start,
  -(WALL + BAR.width),
  (tongues.at(-1)?.position ?? 0) + BAR.pastLastTongue,
  -WALL,
);

export const sliderShape = rect(-0.2, -(WALL + BAR.width + SLIDER.past), WALL, -(WALL - 0.5));

export interface Connector {
  body: Point[];
  ears: Point[];
  /** Lines on the face. */
  magnets: Point[][];
}

/** Connector on one edge. `side` -1: in the wall with the lock, 1: in the wall of the neighbour. */
export function connector(side: -1 | 1): Connector {
  const face = -side * protrusion;
  const ear = face + side * EAR.behindFace;
  const half = body.length / 2;

  return {
    body: rect(position - half, face, position + half, face + side * body.depth),
    ears: rect(position - EAR.length / 2, ear, position + EAR.length / 2, ear + side * EAR.depth),
    magnets: [-1, 1].map((end) => {
      const middle = position + (end * MAGNET.spacing) / 2;
      return [
        [middle - MAGNET.width / 2, face],
        [middle + MAGNET.width / 2, face],
      ];
    }),
  };
}

/** Pin 1 is at the rear. */
export const connectorPins = pins.map((name, index) => ({
  name,
  number: index + 1,
  x: position + ((pins.length - 1) / 2 - index) * pitch,
}));

/** Parts of the plan that the detail views show: `viewBox` values. */
export const PLAN_VIEWS = {
  whole: { x: -11, y: -EDGE, width: DEPTH + 13, height: 2 * EDGE + 2 },
  lock: { x: -11, y: -12.5, width: 39, height: 26 },
  connector: { x: position - 19.5, y: -12.7, width: 39, height: 26 },
} as const;

export type PlanView = keyof typeof PLAN_VIEWS;
