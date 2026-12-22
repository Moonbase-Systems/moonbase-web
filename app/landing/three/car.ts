/* The visit of the car: small, on its way downhill, until a hole in front of it takes it. */
import { Group, MathUtils, Mesh, MeshStandardMaterial, PointLight } from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { LANDING_MODELS, landingMediaUrl } from '../constants/media';
import { makeAnomaly } from '../motion/anomaly';
import { type CarFlight, carShare, glowOf, HOLE, stepAt, visitLength } from '../motion/car-visit';
import { sway } from '../motion/flight';
import type { Random } from '../motion/glitch';
import { AS_LINES, createAnomalyMesh } from './anomaly-mesh';
import { showWhere } from './glitch-mask';
import { HOLOGRAM_COLOR, linesOf, loadSegments, makeLines } from './lines';

/** All lengths in pixels of a window 1440 wide. The car is four metres long. */
const LOOK = { cell: 8, line: 1, half: 5, meter: 16 } as const;
/** Behind the cut by this much, nothing of it is left to see. */
const GONE = 60;

/** The nose of the model is at -z. It goes first, turned a little to the visitor, in degrees. */
const YAW = { [1]: -108, [-1]: 108 } as const;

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
  /** Its middle is the middle of the cut. */
  const event = new Group();
  const hole = new Group();
  /** The slope of the way, and in it the car that sways. */
  const slope = new Group();
  slope.add(car);
  const light = new PointLight(HOLOGRAM_COLOR, 0, 0, 0);
  event.add(hole, slope, light);
  event.visible = false;

  const meshes = HOLE.map(([, size]) => {
    const mesh = createAnomalyMesh(makeAnomaly(random, LOOK.half, size), { cell: LOOK.cell, line: LOOK.line, up: -1 });
    mesh.visible = false;
    hole.add(mesh);
    return mesh;
  });

  return {
    object: event,
    /** `seconds` since it began, `scale` in pixels of this window for one of `LOOK`. False when it is over. */
    move: (seconds: number, scale: number, flight: CarFlight): boolean => {
      const { direction, across, down } = flight;
      const share = carShare(seconds, flight.seconds);
      const step = stepAt(HOLE, seconds - flight.seconds);
      event.visible = seconds < visitLength(flight);
      meshes.forEach((mesh, position) => (mesh.visible = position === step));
      // Made to open downwards, turned so that it opens where the car goes
      hole.rotation.z = (direction * Math.PI) / 2;
      hole.scale.setScalar(scale);
      light.position.set(direction * 60 * scale, 0, 90 * scale);
      // Only on the car, not on what flies elsewhere
      light.distance = 260 * scale;
      light.intensity = 2.4 * glowOf(HOLE, seconds - flight.seconds);

      slope.visible = (share - 1) * across < GONE * scale;
      slope.position.set((share - 1) * across * direction, (1 - share) * down + 3 * scale * sway(seconds, 2.9, 4.3), 0);
      slope.rotation.z = -direction * Math.atan2(down, across) + degToRad(3 * sway(seconds, 3.1));
      car.scale.setScalar(LOOK.meter * scale);
      car.rotation.set(degToRad(16 + 6 * sway(seconds, 3.7)), degToRad(YAW[direction] + 9 * sway(seconds, 4.7)), 0);
      return event.visible;
    },
  };
};

export type CarVisit = Awaited<ReturnType<typeof createCarVisit>>;
