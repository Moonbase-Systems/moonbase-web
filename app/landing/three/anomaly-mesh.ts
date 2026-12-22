/* One opening step of the anomaly in pixels of the page: its cells, and the stencils that cut what passes through. */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  ReplaceStencilOp,
  type Side,
} from 'three';

import type { Anomaly, AnomalyCell } from '../motion/anomaly';
import { HOLOGRAM_COLOR } from './lines';

/** Values of the stencil: beyond the cut nothing of the car is seen, in some cells before it its hologram. */
export const GONE = 3;
export const AS_LINES = 2;

type Point = readonly [number, number];
type AnomalyMeshOptions = {
  /** Side of a cell in pixels. */
  cell: number;
  /** Width of a line in pixels. */
  line: number;
  /** The hole is above its cut (1) or below it (-1). */
  up: 1 | -1;
};

/** How far beyond the cut everything is hidden, in cells: more than the car is long. */
const BEYOND = 16;
const GRID = 4;
const BOTH: Side = 2;
const DARK = new Color(0x050004);
const GREEN = new Color(HOLOGRAM_COLOR);

const createPainter = () => {
  const positions: number[] = [];
  const colors: number[] = [];
  return {
    fill: (points: readonly Point[], color: Color, alpha: number) => {
      points.slice(2).forEach((corner, index) => {
        for (const [x, y] of [points[0]!, points[index + 1]!, corner]) {
          positions.push(x, y, 0);
          colors.push(color.r, color.g, color.b, alpha);
        }
      });
    },
    geometry: () =>
      new BufferGeometry()
        .setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
        .setAttribute('color', new BufferAttribute(new Float32Array(colors), 4)),
  };
};

/** The part of a line from `from` to `to` inside of a shape without a dent. */
const clip = (from: Point, to: Point, shape: readonly Point[]): readonly [Point, Point] | null => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const middle = [0, 1].map((axis) => shape.reduce((sum, point) => sum + point[axis]!, 0) / shape.length);
  let [start, end] = [0, 1];
  for (const [index, a] of shape.entries()) {
    const b = shape[(index + 1) % shape.length]!;
    let normal: Point = [a[1] - b[1], b[0] - a[0]];
    if ((middle[0]! - a[0]) * normal[0] + (middle[1]! - a[1]) * normal[1] < 0) normal = [-normal[0], -normal[1]];
    const distance = (from[0] - a[0]) * normal[0] + (from[1] - a[1]) * normal[1];
    const speed = dx * normal[0] + dy * normal[1];
    if (Math.abs(speed) < 1e-9) {
      if (distance < 0) return null;
    } else if (speed > 0) start = Math.max(start, -distance / speed);
    else end = Math.min(end, -distance / speed);
  }
  if (start >= end) return null;
  const at = (share: number): Point => [from[0] + dx * share, from[1] + dy * share];
  return [at(start), at(end)];
};

const stencilOf = (value: number) =>
  new MeshBasicMaterial({
    colorWrite: false,
    depthTest: false,
    depthWrite: false,
    side: BOTH,
    stencilWrite: true,
    stencilRef: value,
    stencilZPass: ReplaceStencilOp,
  });

export const createAnomalyMesh = ({ cells, cut, half }: Anomaly, { cell: size, line, up }: AnomalyMeshOptions) => {
  const place = (column: number, row: number): Point => [(column - 0.5) * size, row * size * up];
  const cornersOf = ({ column, row, missing }: AnomalyCell): Point[] =>
    [place(column, row), place(column + 1, row), place(column + 1, row + 1), place(column, row + 1)].filter(
      (_, index) => index !== missing,
    );

  const seen = createPainter();
  const lines = createPainter();
  const gone = createPainter();
  const stroke = (from: Point, to: Point, width: number, alpha: number) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const [x, y] = [((from[1] - to[1]) / length) * (width / 2), ((to[0] - from[0]) / length) * (width / 2)];
    seen.fill(
      [
        [from[0] + x, from[1] + y],
        [to[0] + x, to[1] + y],
        [to[0] - x, to[1] - y],
        [from[0] - x, from[1] - y],
      ],
      GREEN,
      alpha,
    );
  };

  for (const cell of cells) {
    const corners = cornersOf(cell);
    const [left, start] = place(cell.column, cell.row);
    if (cell.isHologram) lines.fill(corners, DARK, 1);
    else seen.fill(corners, DARK, 1);
    if (cell.fill === 'full') seen.fill(corners, GREEN, 0.14 + 0.36 * cell.light ** 2);
    if (cell.fill === 'grid' || cell.fill === 'bright grid') {
      for (let index = 1; index < GRID; index += 1) {
        const step = (index / GRID) * size;
        for (const [from, to] of [
          [[left + step, start] as const, [left + step, start + size * up] as const],
          [[left, start + step * up] as const, [left + size, start + step * up] as const],
        ] as const) {
          const part = clip(from, to, corners);
          if (part) stroke(...part, line * 0.75, cell.fill === 'grid' ? 0.3 : 0.62);
        }
      }
    }
  }
  // The frames come last, so no neighbour lies over them
  for (const cell of cells) {
    const corners = cornersOf(cell);
    const alpha = cell.isHologram ? 0.85 : 0.35 + 0.65 * cell.light;
    corners.forEach((corner, index) => stroke(corner, corners[(index + 1) % corners.length]!, line, alpha));
  }

  const edge = half + 1;
  cut.forEach((row, index) => {
    const column = index - edge;
    const atCut = cells.find((cell) => cell.column === column && cell.row === row && !cell.isHologram);
    if (atCut) gone.fill(cornersOf(atCut), DARK, 1);
    const from = atCut ? row + 1 : row;
    // The outermost columns go on to the side: nothing may look out of the end of the hole
    const reach = Math.abs(column) === edge ? BEYOND : 0;
    const [first, last] = [column - (column < 0 ? reach : 0), column + 1 + (column > 0 ? reach : 0)];
    gone.fill([place(first, from), place(last, from), place(last, BEYOND), place(first, BEYOND)], DARK, 1);
  });

  const look = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: BOTH,
    // In two passes the frames could end up under the dark cells
    forceSinglePass: true,
    toneMapped: false,
  });
  const group = new Group();
  const meshes = [
    { mesh: new Mesh(lines.geometry(), stencilOf(AS_LINES)), order: -3 },
    { mesh: new Mesh(gone.geometry(), stencilOf(GONE)), order: -2 },
    { mesh: new Mesh(seen.geometry(), look), order: 5 },
  ];
  for (const { mesh, order } of meshes) {
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
};
