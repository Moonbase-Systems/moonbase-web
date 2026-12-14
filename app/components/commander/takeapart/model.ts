/**
 * Geometry facts of the take-apart view, read from the CAD export (`app/data/scene.json`).
 *
 * Source: `cad/web/export/scene.json` of moonbase-commander, PR #253. It belongs to the exported `row-b1.glb` whose
 * sha256 starts with 4c24e4047749de9c: take both from the same export.
 *
 * Everything here is in millimetres and in the model frame: x along the row, y away from the operator, z up.
 */
import { MODULE_IDS, type ModuleId } from '../../../data/commander';
import sceneJson from '../../../data/scene.json';

export type Vec3 = readonly [x: number, y: number, z: number];
export type Box = readonly [min: Vec3, max: Vec3];

export interface ScenePart {
  id: string;
  module: string;
  layer: number;
  step: string;
  dir: Vec3 | null;
  /** In the frame of the module, at rest. */
  box: Box;
}

export interface SceneUnit {
  id: string;
  index: number;
  kind: ModuleId | 'cap';
  bay: 'front' | 'rear' | null;
  origin: Vec3;
  size: Vec3;
  explode: { gap: number; layers: Readonly<Record<string, number>> };
  boards: Readonly<Record<string, number>>;
  leds: { addressable: number; status: number };
}

interface SceneData {
  size: Vec3;
  explode: { gap: number; spread: number; layers: Readonly<Record<string, number>>; insert_lift: number };
  materials: { leds: readonly string[]; screens: readonly string[] };
  modules: readonly SceneUnit[];
  parts: readonly ScenePart[];
}

export const SCENE = sceneJson as unknown as SceneData;

export const UNITS = SCENE.modules;
export const PARTS = SCENE.parts;

const UNIT_BY_ID = new Map(UNITS.map((unit) => [unit.id, unit]));
const PART_BY_ID = new Map(PARTS.map((part) => [part.id, part]));

export function unitById(id: string): SceneUnit {
  const unit = UNIT_BY_ID.get(id);

  if (!unit) {
    throw new Error(`scene.json has no module ${id}`);
  }
  return unit;
}

export function partById(id: string): ScenePart {
  const part = PART_BY_ID.get(id);

  if (!part) {
    throw new Error(`scene.json has no part ${id}`);
  }
  return part;
}

/** The row holds two channel strips; the view isolates the first of a kind. */
export const UNIT_OF_MODULE = Object.fromEntries(
  MODULE_IDS.map((id) => [id, UNITS.find(({ kind }) => kind === id)!.id]),
) as Readonly<Record<ModuleId, string>>;

/** Circuit boards in a module. */
export function boardCount(unit: SceneUnit): number {
  return Object.values(unit.boards).reduce((sum, count) => sum + count, 0);
}
