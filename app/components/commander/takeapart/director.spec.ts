import { describe, expect, it } from 'vitest';

import { LAYOUTS, MODULE_IDS, MODULES, rowWidth } from '../../../data/commander';
import { tourFrame, tourTimeline } from '../../../utils/step-tour';
import { calloutsOf, START_STATE, STEPS, tourShot } from './director';
import { partById, PARTS, SCENE, UNIT_OF_MODULE, unitById, UNITS, type Vec3 } from './model';
import { cameraAxes, isHidden, PARAMS, partOffset, type Pose, poseOf, unitOffset, type Viewport, VIEWS } from './pose';

const VIEWPORT: Viewport = { aspect: 16 / 9, fill: [0.66, 0.86] };
const TIMELINE = tourTimeline(STEPS);

function shotAt(time: number) {
  const { progress, completed, running } = tourFrame(TIMELINE, time);
  const index = running ?? completed - 1;
  const step = STEPS[index]?.id ?? null;

  return tourShot(
    {
      step,
      progress: step ? progress[step] : 1,
      rest: Math.max(0, time - (TIMELINE.spans[index]?.end ?? 0)),
      time,
      length: TIMELINE.length,
    },
    VIEWPORT,
  );
}

const moments = (gap: number) => Array.from({ length: Math.floor(TIMELINE.length / gap) }, (_, index) => index * gap);

/** Middle of a part in the model frame. */
function middle(partId: string, pose: Pose): Vec3 {
  const part = partById(partId);
  const unit = unitById(part.module);
  const move = unitOffset(unit, pose);
  const lift = partOffset(part, unit, pose);

  return [0, 1, 2].map(
    (axis) => unit.origin[axis]! + move[axis]! + lift[axis]! + (part.box[0][axis]! + part.box[1][axis]!) / 2,
  ) as unknown as Vec3;
}

/** Place on the picture, where 1 is half of its height. */
function onPicture(point: Vec3, { camera }: Pose): readonly [number, number] {
  const { right, up, back } = cameraAxes(camera.azimuth, camera.elevation);
  const from = point.map((value, axis) => value - camera.target[axis]!) as unknown as Vec3;
  const along = (axis: Vec3) => from[0] * axis[0] + from[1] * axis[1] + from[2] * axis[2];
  const scale = Math.tan((PARAMS.fov * Math.PI) / 360) * (camera.distance - along(back));

  return [along(right) / scale, along(up) / scale];
}

describe('scene.json', () => {
  it('agrees with the data model of the site', () => {
    for (const id of MODULE_IDS) {
      const unit = unitById(UNIT_OF_MODULE[id]);
      const { width, depth, height } = MODULES[id].size;

      expect(unit.size, id).toEqual([width, depth, height]);
      expect(unit.leds.addressable, id).toBe(MODULES[id].leds);
    }
    expect(SCENE.size[0]).toBe(rowWidth(LAYOUTS.B1));
  });

  it('has every part that a label points at', () => {
    const states = [
      START_STATE,
      ...STEPS.map(({ state }) => state),
      ...MODULE_IDS.map((module) => ({ ...START_STATE, module, explode: 1 })),
    ];

    for (const { part } of states.flatMap(calloutsOf)) {
      expect(() => partById(part)).not.toThrow();
    }
  });
});

describe('take-apart tour', () => {
  it('loops without a jump', () => {
    expect(STEPS.at(-1)?.state).toEqual(START_STATE);
  });

  it('moves every visible part without a jump', () => {
    const gap = 1 / 60;
    let places = new Map<string, readonly [number, number]>();
    let speeds = new Map<string, number>();
    const tooFast: string[] = [];
    const jumps: string[] = [];

    for (const time of moments(gap)) {
      const { pose } = shotAt(time);
      const nextPlaces = new Map<string, readonly [number, number]>();
      const nextSpeeds = new Map<string, number>();

      for (const { id, module } of PARTS) {
        if (isHidden(pose.units[module]!)) {
          continue;
        }
        const place = onPicture(middle(id, pose), pose);
        const last = places.get(id);

        nextPlaces.set(id, place);
        if (!last || Math.abs(place[0]) > VIEWPORT.aspect || Math.abs(place[1]) > 1) {
          continue;
        }
        const speed = Math.hypot(place[0] - last[0], place[1] - last[1]);
        const before = speeds.get(id);

        nextSpeeds.set(id, speed);
        // Shares of half the picture height in one frame. A jump is a sudden change of speed, not a fast move
        if (speed > 0.15) {
          tooFast.push(`${id} at ${time.toFixed(2)} s: ${speed}`);
        }
        if (before !== undefined && Math.abs(speed - before) > 0.02) {
          jumps.push(`${id} at ${time.toFixed(2)} s: ${before} to ${speed}`);
        }
      }
      places = nextPlaces;
      speeds = nextSpeeds;
    }
    expect(tooFast).toEqual([]);
    expect(jumps).toEqual([]);
  });

  it('lifts inserts clear of the bay before anything moves sideways', () => {
    const bay = UNITS.find(({ kind }) => kind === 'bay')!;
    const inserts = UNITS.filter((unit) => unit.bay);
    const wall = bay.size[2];

    for (const time of moments(0.05)) {
      const { pose } = shotAt(time);
      const bayX = unitOffset(bay, pose)[0];

      for (const insert of inserts) {
        const [x, , z] = unitOffset(insert, pose);
        const apart = Math.abs(x - bayX);

        if (apart > 0.5 && apart < bay.size[0]) {
          expect(insert.origin[2] + z, `${insert.id} at ${time.toFixed(2)} s`).toBeGreaterThan(wall);
        }
      }
    }
  });

  it('never lets two neighbours in the row overlap', () => {
    const row = UNITS.filter((unit) => !unit.bay);

    for (const time of moments(0.05)) {
      const { pose } = shotAt(time);
      const edges = row.map((unit) => {
        const x = unit.origin[0] + unitOffset(unit, pose)[0];

        return [x, x + unit.size[0]] as const;
      });

      for (const [index, [start]] of edges.entries()) {
        if (index > 0) {
          expect(start, `${row[index]!.id} at ${time.toFixed(2)} s`).toBeGreaterThanOrEqual(edges[index - 1]![1]);
        }
      }
    }
  });

  it('keeps every state inside the picture', () => {
    for (const module of [null, ...MODULE_IDS]) {
      for (const view of VIEWS.filter((id) => id === 'hero' || id === 'top')) {
        for (const explode of [0, 0.5, 1]) {
          const pose = poseOf({ ...START_STATE, module, view, explode }, VIEWPORT);

          for (const { id, module: unitId } of PARTS) {
            if (isHidden(pose.units[unitId]!)) {
              continue;
            }
            const [x, y] = onPicture(middle(id, pose), pose);

            expect(Math.abs(x), `${id} ${view}`).toBeLessThanOrEqual(VIEWPORT.aspect * VIEWPORT.fill[0] + 1e-6);
            expect(Math.abs(y), `${id} ${view}`).toBeLessThanOrEqual(VIEWPORT.fill[1] + 1e-6);
          }
        }
      }
    }
  });
});
