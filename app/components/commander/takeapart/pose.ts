/**
 * The one state function of the take-apart view: `poseOf(state)` gives every number the scene needs, `mixPose` blends
 * two poses. Nothing in the scene is animated outside these two functions, so any moment can be drawn on its own.
 */
import type { ModuleId } from '../../../data/commander';
import {
  type Box,
  PARTS,
  SCENE,
  type ScenePart,
  type SceneUnit,
  UNIT_OF_MODULE,
  unitById,
  UNITS,
  type Vec3,
} from './model';

export const VIEWS = ['hero', 'top', 'rear', 'joint'] as const;

export type ViewId = (typeof VIEWS)[number];

export interface TakeApartState {
  /** The isolated module, or null for the whole row. */
  module: ModuleId | null;
  /** 0 assembled, 1 fully apart. */
  explode: number;
  /** LEDs and screens. */
  lit: boolean;
  view: ViewId;
}

export interface Viewport {
  aspect: number;
  /** Share of the width and height that the model may take; the rest belongs to the labels. */
  fill: readonly [width: number, height: number];
}

export interface UnitPose {
  /** Steps aside along the row: -1 to the left, 1 to the right, 0 in its place. */
  aside: number;
  /** An insert's way out of its bay: 0 docked, 0.5 held above the bay, 1 on the desk. */
  out: number;
  /** 0 assembled, 1 apart. */
  explode: number;
}

export interface CameraPose {
  target: Vec3;
  /** Degrees. 0 looks from the operator's side, positive from the right. */
  azimuth: number;
  /** Degrees above the desk. */
  elevation: number;
  distance: number;
  /** Radius of a sphere around the visible parts, for the light. */
  radius: number;
}

export interface Pose {
  /** The whole row apart, layer by layer. */
  row: number;
  /** Two neighbours apart at `PARAMS.joint.index`. */
  joint: number;
  light: number;
  units: Readonly<Record<string, UnitPose>>;
  camera: CameraPose;
}

/** All distances in millimetres, angles in degrees. Fix a collision here, never with the camera. */
export const PARAMS = {
  fov: 24,
  /** How far a module steps aside: beyond the edge of the picture. */
  aside: 430,
  insert: {
    /** Clear of the bay walls (35.5 mm) with the 8 mm the insert reaches into it. */
    lift: 62,
    /** From the docked height down to the desk. */
    ground: -5.3,
    up: 0.35,
    down: 0.65,
  },
  joint: {
    /** The module right of the opened joint. */
    index: 3,
    gap: 110,
  },
  /** Latch sliders leave the bay along their rails before the layers part. */
  slider: { share: 0.4 },
  views: {
    hero: { azimuth: -28, elevation: 32, explodedElevation: 17 },
    top: { azimuth: 0, elevation: 88, explodedElevation: 62 },
    rear: { azimuth: -160, elevation: 20, explodedElevation: 14 },
    joint: { azimuth: 132, elevation: 30, explodedElevation: 30 },
  },
} as const;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export const smooth = (value: number) => {
  const x = clamp01(value);

  return x * x * (3 - 2 * x);
};

const lerp = (a: number, b: number, share: number) => a + (b - a) * share;

/** Offset of an insert above its docked place. `bayTop` is the height the exploded bay adds. */
export function insertHeight(out: number, bayTop: number): number {
  const { lift, ground, up, down } = PARAMS.insert;
  const high = lift + bayTop;

  if (out <= down) {
    return high * smooth(out / up);
  }
  return lerp(high, ground, smooth((out - down) / (1 - down)));
}

const BAY = UNITS.find(({ kind }) => kind === 'bay')!;

/** Height that taking the bay apart adds on top of it. */
const BAY_EXPLODED_TOP = Math.max(...Object.values(BAY.explode.layers)) + BAY.explode.gap;

export function unitOffset(unit: SceneUnit, pose: Pose): Vec3 {
  const { aside, out } = pose.units[unit.id]!;
  const { joint } = PARAMS;

  const x =
    PARAMS.aside * aside +
    SCENE.explode.spread * unit.index * pose.row +
    (unit.index >= joint.index ? joint.gap * pose.joint : 0);
  const z = unit.bay
    ? insertHeight(out, BAY_EXPLODED_TOP * pose.units[BAY.id]!.explode) + SCENE.explode.insert_lift * pose.row
    : 0;

  return [x, 0, z];
}

/** Parts that leave along the desk, not upwards, with the way they need to clear their rails. */
function slideOut({ dir, box }: ScenePart): number {
  return dir && dir[2] === 0 && dir[1] !== 0 ? dir[1] * (box[1][1] - box[0][1] + 6) : 0;
}

const SLIDERS = new Map(PARTS.filter(({ module }) => module === BAY.id).map((part) => [part.id, slideOut(part)]));

export function partOffset(part: ScenePart, unit: SceneUnit, pose: Pose): Vec3 {
  const { explode } = pose.units[unit.id]!;
  const own = unit.explode.layers[part.layer] ?? 0;
  // Inserts rise as a whole in the exploded row, and the end cap stays on the desk
  const inRow = unit.bay || unit.kind === 'cap' ? 0 : (SCENE.explode.layers[part.layer] ?? 0);
  const slide = SLIDERS.get(part.id) ?? 0;

  if (slide) {
    const { share } = PARAMS.slider;
    const amount = Math.max(explode, pose.row);

    return [
      0,
      slide * smooth(amount / share),
      (own * explode + inRow * pose.row) * smooth((amount - share) / (1 - share)),
    ];
  }
  return [0, 0, own * explode + inRow * pose.row];
}

export const isHidden = ({ aside }: UnitPose) => Math.abs(aside) > 0.98;

/** Box around everything in the picture, in the model frame. */
export function boundsOf(pose: Omit<Pose, 'camera'>, include: (part: ScenePart) => boolean = () => true): Box {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const whole = pose as Pose;

  for (const part of PARTS) {
    const unit = unitById(part.module);

    if (isHidden(pose.units[unit.id]!) || !include(part)) {
      continue;
    }
    const move = unitOffset(unit, whole);
    const lift = partOffset(part, unit, whole);

    for (const axis of [0, 1, 2] as const) {
      const base = unit.origin[axis] + move[axis] + lift[axis];

      min[axis] = Math.min(min[axis], base + part.box[0][axis]);
      max[axis] = Math.max(max[axis], base + part.box[1][axis]);
    }
  }
  return [min, max];
}

/** Unit vectors of the camera: to its right, up, and from the target towards the camera. */
export function cameraAxes(azimuth: number, elevation: number): { right: Vec3; up: Vec3; back: Vec3 } {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;

  return {
    right: [Math.cos(a), Math.sin(a), 0],
    up: [-Math.sin(a) * Math.sin(e), Math.cos(a) * Math.sin(e), Math.cos(e)],
    back: [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)],
  };
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Places the camera so that the box fills the free part of the picture. */
export function fitCamera(box: Box, azimuth: number, elevation: number, { aspect, fill }: Viewport): CameraPose {
  const { right, up, back } = cameraAxes(azimuth, elevation);
  const tanY = Math.tan((PARAMS.fov * Math.PI) / 360);
  const limitX = tanY * aspect * fill[0];
  const limitY = tanY * fill[1];
  const centre: Vec3 = [(box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2, (box[0][2] + box[1][2]) / 2];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((bits): Vec3 => {
    const pick = (axis: 0 | 1 | 2) => ((bits >> axis) & 1 ? box[1] : box[0])[axis];
    const corner: Vec3 = [pick(0), pick(1), pick(2)];
    const from: Vec3 = [corner[0] - centre[0], corner[1] - centre[1], corner[2] - centre[2]];

    return [dot(from, right), dot(from, up), dot(from, back)];
  });
  const radius = Math.max(...corners.map((corner) => Math.hypot(...corner)));

  let shiftX = 0;
  let shiftY = 0;
  let distance = radius * 4;

  // The nearest corner decides the distance and the perspective moves the middle, so a few rounds settle both
  for (let round = 0; round < 12; round += 1) {
    distance = Math.max(
      ...corners.map(([x, y, z]) => z + Math.max(Math.abs(x - shiftX) / limitX, Math.abs(y - shiftY) / limitY)),
    );
    const shown = corners.map(([x, y, z]) => [(x - shiftX) / (distance - z), (y - shiftY) / (distance - z)] as const);
    const xs = shown.map(([x]) => x);
    const ys = shown.map(([, y]) => y);

    shiftX += ((Math.min(...xs) + Math.max(...xs)) / 2) * distance;
    shiftY += ((Math.min(...ys) + Math.max(...ys)) / 2) * distance;
  }

  return {
    target: [
      centre[0] + right[0] * shiftX + up[0] * shiftY,
      centre[1] + right[1] * shiftX + up[1] * shiftY,
      centre[2] + right[2] * shiftX + up[2] * shiftY,
    ],
    azimuth,
    elevation,
    distance,
    radius,
  };
}

/** What the joint view looks at: the rear part of both edges, with the contacts and the lock. */
const JOINT_PARTS = new Set(
  [PARAMS.joint.index - 1, PARAMS.joint.index].flatMap((index) => {
    const unit = UNITS.find((candidate) => candidate.index === index)!;

    return index < PARAMS.joint.index ? [`${unit.id}/lock-bar`, `${unit.id}/lock-block-3`] : [`${unit.id}/feet`];
  }),
);

export function poseOf(state: TakeApartState, viewport: Viewport): Pose {
  const joint = state.view === 'joint' ? 1 : 0;
  const module = joint ? null : state.module;
  const explode = joint ? 0 : clamp01(state.explode);
  const selected = module ? unitById(UNIT_OF_MODULE[module]) : null;

  const units = Object.fromEntries(
    UNITS.map((unit): [string, UnitPose] => {
      if (!selected) {
        return [unit.id, { aside: 0, out: 0, explode: 0 }];
      }
      if (unit.id === selected.id) {
        return [unit.id, { aside: 0, out: unit.bay ? 1 : 0, explode }];
      }
      if (selected.kind === 'bay' && unit.bay) {
        return [unit.id, { aside: 0, out: 0.5, explode: 0 }];
      }
      return [unit.id, { aside: unit.index < selected.index ? -1 : 1, out: 0, explode: 0 }];
    }),
  );
  const body = { row: selected ? 0 : explode, joint, light: state.lit ? 1 : 0, units };
  const { azimuth, elevation, explodedElevation } = PARAMS.views[state.view];
  const whole = joint ? jointBounds(body) : boundsOf(body);
  // Behind the closed row the sockets are the subject, not the whole width
  const box = state.view === 'rear' && !module ? mixBox(PORTS_BOX, whole, smooth(explode * 5)) : whole;

  return { ...body, camera: fitCamera(box, azimuth, lerp(elevation, explodedElevation, explode), viewport) };
}

const CORE = unitById(UNIT_OF_MODULE.core);

const PORTS_BOX: Box = [
  [CORE.origin[0] - 10, 170, 0],
  [CORE.origin[0] + CORE.size[0] + 10, CORE.size[1], 45],
];

function mixBox(a: Box, b: Box, share: number): Box {
  const corner = (index: 0 | 1): Vec3 => [
    lerp(a[index][0], b[index][0], share),
    lerp(a[index][1], b[index][1], share),
    lerp(a[index][2], b[index][2], share),
  ];

  return [corner(0), corner(1)];
}

function jointBounds(body: Omit<Pose, 'camera'>): Box {
  const [min, max] = boundsOf(body, ({ id }) => JOINT_PARTS.has(id));

  return [
    [min[0] - 20, 120, 0],
    [Math.min(max[0], min[0] + PARAMS.joint.gap * 0.8), 236, 40],
  ];
}

/** Share of a change that happens between two moments of the transition. */
const during = (from: number, to: number, share: number) => smooth((share - from) / (to - from));

/**
 * Blends two poses. A change that moves modules runs in stages, so that parts never cross: the open one closes, the
 * neighbours move, the next one opens.
 */
export function mixPose(a: Pose, b: Pose, share: number): Pose {
  if (share <= 0) {
    return a;
  }
  if (share >= 1) {
    return b;
  }
  const staged =
    a.joint !== b.joint ||
    UNITS.some(({ id }) => a.units[id]!.aside !== b.units[id]!.aside || a.units[id]!.out !== b.units[id]!.out);
  const whole = smooth(share);
  const closing = staged ? during(0, 0.35, share) : whole;
  const opening = staged ? during(0.55, 1, share) : whole;
  const moving = during(0.35, 0.7, share);
  const open = (from: number, to: number) => lerp(from, to, to > from ? opening : closing);

  return {
    row: open(a.row, b.row),
    joint: lerp(a.joint, b.joint, during(0.2, 0.8, share)),
    light: lerp(a.light, b.light, during(0, 0.4, share)),
    units: Object.fromEntries(
      UNITS.map(({ id }): [string, UnitPose] => {
        const from = a.units[id]!;
        const to = b.units[id]!;

        return [
          id,
          {
            aside: lerp(from.aside, to.aside, moving),
            out: lerp(from.out, to.out, share),
            explode: open(from.explode, to.explode),
          },
        ];
      }),
    ),
    camera: mixCamera(a.camera, b.camera, whole),
  };
}

function mixCamera(a: CameraPose, b: CameraPose, share: number): CameraPose {
  // The short way round
  const turn = ((((b.azimuth - a.azimuth) % 360) + 540) % 360) - 180;

  return {
    target: [
      lerp(a.target[0], b.target[0], share),
      lerp(a.target[1], b.target[1], share),
      lerp(a.target[2], b.target[2], share),
    ],
    azimuth: a.azimuth + turn * share,
    elevation: lerp(a.elevation, b.elevation, share),
    distance: a.distance * (b.distance / a.distance) ** share,
    radius: lerp(a.radius, b.radius, share),
  };
}
