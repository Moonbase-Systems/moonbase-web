/* The visit of the car: a hole in space lets it out, it hangs there and turns, and another hole takes it back. */
import { Group, MathUtils, Mesh, MeshStandardMaterial, PointLight } from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { LANDING_MODELS, landingMediaUrl } from '../constants/media';
import { makeAnomaly } from '../motion/anomaly';
import {
  type AnomalyStep,
  carHeight,
  FIRST_HOLE,
  glowOf,
  isCarThere,
  SECOND_HOLE,
  stepAt,
  VISIT_SECONDS,
} from '../motion/car-visit';
import { sway } from '../motion/flight';
import type { Random } from '../motion/glitch';
import { AS_LINES, createAnomalyMesh } from './anomaly-mesh';
import { showWhere } from './glitch-mask';
import { HOLOGRAM_COLOR, linesOf, loadSegments, makeLines } from './lines';

/** All lengths in pixels of a window 1440 wide. */
const LOOK = { cell: 26, line: 1.5, half: 9, meter: 92, /** From the middle of the car to a cut. */ cut: 118 };

const { degToRad } = MathUtils;

const loadCar = async () => {
  const { textured, lines } = LANDING_MODELS.car;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [{ scene: car }, segments] = await Promise.all([
    loader.loadAsync(landingMediaUrl(textured)),
    loadSegments(lines),
  ]);
  car.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    for (const material of [node.material].flat()) {
      if (material instanceof MeshStandardMaterial) material.envMapIntensity = 1.15;
      showWhere(material, 0);
    }
  });
  const hologram = makeLines(linesOf(segments), { width: 1.1, opacity: 0.9 });
  showWhere(hologram.material, AS_LINES);
  hologram.renderOrder = 1;
  return new Group().add(car, hologram);
};

export const createCarVisit = async (random: Random = Math.random) => {
  const car = await loadCar();
  const event = new Group();
  const body = new Group();
  body.add(car);
  const lights = [1, -1].map((side) => {
    const light = new PointLight(HOLOGRAM_COLOR, 0, 0, 0);
    light.position.set(0, side * 260, 120);
    event.add(light);
    return light;
  });
  event.add(body);
  event.visible = false;

  const makeHole = (steps: readonly AnomalyStep[], up: 1 | -1) =>
    steps.map(([, size]) => {
      const mesh = createAnomalyMesh(makeAnomaly(random, LOOK.half, size), { cell: LOOK.cell, line: LOOK.line, up });
      mesh.position.y = up * LOOK.cut;
      mesh.visible = false;
      event.add(mesh);
      return mesh;
    });
  const holes = [
    { steps: FIRST_HOLE, meshes: makeHole(FIRST_HOLE, 1) },
    { steps: SECOND_HOLE, meshes: makeHole(SECOND_HOLE, -1) },
  ];

  return {
    object: event,
    length: VISIT_SECONDS,
    /** `seconds` since it began, `scale` in pixels of this window for one of `LOOK`. */
    move: (seconds: number, scale: number) => {
      event.visible = seconds < VISIT_SECONDS;
      event.scale.setScalar(scale);
      holes.forEach(({ steps, meshes }, index) => {
        const step = stepAt(steps, seconds);
        meshes.forEach((mesh, position) => (mesh.visible = position === step));
        lights[index]!.intensity = 2.4 * glowOf(steps, seconds);
      });
      body.visible = isCarThere(seconds);
      // Far enough to be gone behind the cut with all its length
      const way = LOOK.cut + LOOK.meter * 1.7;
      body.position.set(5 * sway(seconds, 4.1), -carHeight(seconds) * way + 7 * sway(seconds, 2.9, 4.3), 0);
      body.scale.setScalar(LOOK.meter);
      body.rotation.set(
        degToRad(14 + 5 * sway(seconds, 3.7)),
        degToRad(150 + 34 * seconds),
        degToRad(-9 + 7 * sway(seconds, 5.3) - 3 * carHeight(seconds)),
      );
    },
  };
};

export type CarVisit = Awaited<ReturnType<typeof createCarVisit>>;
