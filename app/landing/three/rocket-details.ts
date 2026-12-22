/* What is only on one side of the hull: with it one sees the hologram of the rocket turn. */
import {
  BackSide,
  type BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Path,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';

import { showOutside } from './glitch-mask';
import { dimBehind, HOLOGRAM_COLOR, linesOf, makeLines } from './lines';

type Corner = readonly [number, number];
type Outline = readonly Corner[];

/** Block letters, 5 wide and 7 high: the outer line first, then the holes. */
const O: readonly Outline[] = [
  [
    [1.2, 0],
    [3.8, 0],
    [5, 1.4],
    [5, 5.6],
    [3.8, 7],
    [1.2, 7],
    [0, 5.6],
    [0, 1.4],
  ],
  [
    [1.9, 1.5],
    [3.1, 1.5],
    [3.5, 2],
    [3.5, 5],
    [3.1, 5.5],
    [1.9, 5.5],
    [1.5, 5],
    [1.5, 2],
  ],
];
const LETTERS: readonly (readonly Outline[])[] = [
  [
    [
      [0, 0],
      [0, 7],
      [1.6, 7],
      [2.5, 4.2],
      [3.4, 7],
      [5, 7],
      [5, 0],
      [3.6, 0],
      [3.6, 4],
      [2.5, 1],
      [1.4, 4],
      [1.4, 0],
    ],
  ],
  O,
  O,
  [
    [
      [0, 0],
      [0, 7],
      [1.5, 7],
      [3.6, 2.8],
      [3.6, 7],
      [5, 7],
      [5, 0],
      [3.5, 0],
      [1.4, 4.2],
      [1.4, 0],
    ],
  ],
  [
    [
      [0, 0],
      [0, 7],
      [3.8, 7],
      [4.7, 6.2],
      [4.7, 4.4],
      [4.1, 3.6],
      [5, 2.7],
      [5, 0.9],
      [4.1, 0],
    ],
    [
      [1.5, 1.4],
      [3.2, 1.4],
      [3.5, 1.7],
      [3.5, 2.5],
      [3.2, 2.8],
      [1.5, 2.8],
    ],
    [
      [1.5, 4.2],
      [3, 4.2],
      [3.3, 4.5],
      [3.3, 5.3],
      [3, 5.6],
      [1.5, 5.6],
    ],
  ],
  [
    [
      [0, 0],
      [1.7, 7],
      [3.3, 7],
      [5, 0],
      [3.5, 0],
      [3.1, 1.6],
      [1.9, 1.6],
      [1.5, 0],
    ],
    [
      [2.2, 3],
      [2.8, 3],
      [2.5, 4.6],
    ],
  ],
  [
    [
      [0, 1.5],
      [0, 0],
      [4, 0],
      [5, 1.1],
      [5, 3.3],
      [4, 4.2],
      [1.5, 4.2],
      [1.5, 5.6],
      [4.8, 5.6],
      [4.8, 7],
      [1, 7],
      [0, 5.9],
      [0, 3.7],
      [1, 2.8],
      [3.5, 2.8],
      [3.5, 1.5],
    ],
  ],
  [
    [
      [0, 0],
      [0, 7],
      [4.8, 7],
      [4.8, 5.6],
      [1.5, 5.6],
      [1.5, 4.2],
      [4.3, 4.2],
      [4.3, 2.8],
      [1.5, 2.8],
      [1.5, 1.4],
      [5, 1.4],
      [5, 0],
    ],
  ],
];

/** The two corners and the dot of the Moonbase mark, 10 by 10. */
const MARK: readonly Outline[] = [
  [
    [0, 6],
    [0, 10],
    [4, 10],
    [4, 9],
    [1, 9],
    [1, 6],
  ],
  [
    [6, 0],
    [10, 0],
    [10, 4],
    [9, 4],
    [9, 1],
    [6, 1],
  ],
  Array.from({ length: 20 }, (_, index): Corner => {
    const angle = (index / 20) * Math.PI * 2;
    return [5 + 1.9 * Math.cos(angle), 5 + 1.9 * Math.sin(angle)];
  }),
];

/** Around the axis in radians, as on the painted rocket: the name on one side, the cable tunnel on the other. */
const NAME = { angle: 0.63, from: 0.166, letter: 0.026, step: 0.0315, size: 0.056 };
const SIGN = { angle: NAME.angle, from: 0.505, size: 0.056 };
const TUNNEL = { angle: NAME.angle + Math.PI, from: 0.05, to: 0.655, half: 0.13, rise: 0.007, rung: 0.0275 };
const SEAM = { angle: NAME.angle - Math.PI * 0.52, from: 0.045, to: 0.84 };
/** Above the lines of the hull. */
const LIFT = 0.0015;
/** The longest straight line on the round hull. */
const EDGE = 0.008;

export const createRocketDetails = (widthAt: (height: number) => number) => {
  /** A place on the hull: `up` along the axis, `across` to the right of the viewer in heights of the rocket. */
  const onHull = (up: number, across: number, angle: number): [number, number, number] => {
    const width = widthAt(up) + LIFT;
    const at = angle + across / width;
    return [Math.sin(at) * width, up, Math.cos(at) * width];
  };
  const thin: number[] = [];
  const bold: number[] = [];
  const line = (target: number[], from: Corner, to: Corner, angle: number) => {
    const pieces = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / EDGE));
    for (let index = 0; index < pieces; index += 1) {
      for (const share of [index / pieces, (index + 1) / pieces]) {
        target.push(...onHull(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, angle));
      }
    }
  };

  const fills: BufferGeometry[] = [];
  const paint = (outlines: readonly Outline[], angle: number) => {
    for (const outline of outlines) {
      outline.forEach((corner, index) => line(bold, corner, outline[(index + 1) % outline.length]!, angle));
    }
    const [outer = [], ...holes] = outlines.map((outline) => outline.map(([up, across]) => new Vector2(up, across)));
    const shape = new Shape(outer);
    shape.holes = holes.map((hole) => new Path(hole));
    const flat = new ShapeGeometry(shape);
    const fine = new TessellateModifier(EDGE * 1.5, 7).modify(flat);
    flat.dispose();
    const places = fine.getAttribute('position');
    for (let index = 0; index < places.count; index += 1) {
      places.setXYZ(index, ...onHull(places.getX(index), places.getY(index), angle));
    }
    fills.push(fine);
  };

  // The name reads from the engines to the top, so the letters have their heads to the left
  LETTERS.forEach((letter, index) =>
    paint(
      letter.map((outline) =>
        outline.map(([x, y]): Corner => [
          NAME.from + index * NAME.step + (x / 5) * NAME.letter,
          (0.5 - y / 7) * NAME.size,
        ]),
      ),
      NAME.angle,
    ),
  );
  for (const part of MARK) {
    paint([part.map(([x, y]): Corner => [SIGN.from + (y / 10) * SIGN.size, (x / 10 - 0.5) * SIGN.size])], SIGN.angle);
  }

  const { angle, from, to, half, rise, rung } = TUNNEL;
  const rail = (up: number, side: number, lift: number): [number, number, number] => {
    const width = widthAt(up) + lift;
    return [Math.sin(angle + side * half) * width, up, Math.cos(angle + side * half) * width];
  };
  for (let up = from; up < to; up += rung) {
    const next = Math.min(up + rung, to);
    for (const side of [-1, 1]) {
      bold.push(...rail(up, side, rise), ...rail(next, side, rise));
      thin.push(...rail(up, side, 0), ...rail(up, side, rise));
    }
    thin.push(...rail(up, -1, rise), ...rail(up, 1, rise));
  }
  line(bold, [SEAM.from, 0], [SEAM.to, 0], SEAM.angle);

  const group = new Group();
  const sets = [
    { points: thin, width: 1, opacity: 0.8 },
    { points: bold, width: 1.7, opacity: 1 },
  ].map(({ points, ...look }) => makeLines(linesOf(new Float32Array(points)), look));
  const backs = sets.map((lines) => {
    showOutside(lines.material);
    return dimBehind(lines);
  });
  const paintwork = new MeshBasicMaterial({
    color: HOLOGRAM_COLOR,
    transparent: true,
    opacity: 0,
    // A letter lies on its side, which turns its face over: this is the side one sees from outside
    side: BackSide,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  showOutside(paintwork);
  group.add(...sets, ...fills.map((geometry) => new Mesh(geometry, paintwork)));

  return {
    group,
    /** From 0, as in the still picture, to 1. */
    show: (share: number) => {
      sets.forEach(({ material }, index) => (material.opacity = share * (index === 0 ? 0.8 : 1)));
      backs.forEach((back) => (back.value = 0));
      paintwork.opacity = 0.42 * share;
    },
  };
};
