/* The rocket at the top of the page: a hologram of green lines, and the painted one that shows through the glitches. */
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { LANDING_MODELS, landingMediaUrl } from '../constants/media';
import { ROCKET_OVERSCAN } from '../constants/motion';
import { ease, follow, sway } from '../motion/flight';
import type { GlitchShape } from '../motion/glitch';
import { createGlitchMask, showInside, showOutside } from './glitch-mask';
import { dimBehind, linesOf, loadSegments, makeLines } from './lines';
import { createRocketDetails } from './rocket-details';
import { createRocketWake } from './rocket-wake';
import { createStage, disposeScene, type StageOptions, warmUp } from './stage';
import { surroundings } from './surroundings';

const { degToRad, radToDeg } = MathUtils;

/** One turn round its own axis. The name of the rocket comes to the front first. */
const TURN_SECONDS = 12;
/** The still picture before it shows the first position, so everything begins softly. */
const START_SECONDS = 2.2;
/** The nose draws a wide loop: the lean goes to the sides, the nod towards the viewer and away. */
const LOOP = { lean: degToRad(12), nod: degToRad(16), seconds: 6.4 };
/** A slower and smaller wave on top of the loop, so that it never repeats exactly. */
const WANDER = { lean: degToRad(3), nod: degToRad(3) };
/** In heights of the rocket: along its axis, and how far away it settles to have room for all of that. */
const HOLD = { along: 0.036, aside: 0.012, away: 0.26, down: 0.012 };
/** On its way out the rocket turns this much more, stands up, climbs and goes away from the viewer. */
const LEAVE = { turn: degToRad(330), roll: degToRad(13), pitch: degToRad(12), climb: 0.8, away: 0.7 };
/** The engines answer to the first pixels of the scroll: they are at full power at this part of a window. */
const THRUST = { from: 0, to: 0.36, flame: 1.5, speed: 2.4 };
const POINTER = { turn: degToRad(14), pitch: degToRad(4), roll: degToRad(3) };
const LAG = { scroll: 6, pointer: 2.6 };
/** How bright the lines at the back of the hull are. */
const BACK = 0.1;

/** Everything below this height, in heights of the rocket, belongs to the engines. */
const ENGINES = 0.036;
/** How wide the hull is at every height; the fins do not count. */
const measureHull = (segments: Float32Array) => {
  const STEPS = 48;
  const widths = new Array<number>(STEPS + 1).fill(0);
  for (let index = 0; index < segments.length; index += 6) {
    const [x = 0, y = 0, z = 0, toX = 0, toY = 0, toZ = 0] = segments.subarray(index, index + 6);
    const [low, high] = [Math.min(y, toY), Math.max(y, toY)];
    const width = Math.min(Math.hypot(x, z), Math.hypot(toX, toZ), 0.053);
    for (let step = Math.floor(low * STEPS); step <= Math.ceil(high * STEPS); step += 1) {
      if (step >= 0 && step <= STEPS) widths[step] = Math.max(widths[step] ?? 0, width);
    }
  }
  return (height: number): number => {
    const step = Math.min(Math.max(height, 0), 1) * STEPS;
    const [below, above] = [widths[Math.floor(step)] ?? 0, widths[Math.ceil(step)] ?? 0];
    return below + (above - below) * (step % 1);
  };
};

/** A ring of light that reads the hologram from the engines to the top, again and again. */
const createScan = (widthAt: (height: number) => number) => {
  const CORNERS = 72;
  const SECONDS = 4.6;
  const circle = Array.from({ length: CORNERS }, (_, index) =>
    [index, index + 1].flatMap((corner) => {
      const angle = (corner / CORNERS) * Math.PI * 2;
      return [Math.cos(angle), 0, Math.sin(angle)];
    }),
  ).flat();
  const geometry = linesOf(new Float32Array(circle));
  // The ring and its trail
  const rings = [0, 0.012, 0.026].map((behind, index) => {
    const ring = makeLines(geometry, { width: index === 0 ? 2.2 : 1.2, opacity: 1 });
    showOutside(ring.material);
    dimBehind(ring).value = BACK;
    return { ring, behind, strength: [1, 0.5, 0.25][index] ?? 0 };
  });
  return {
    rings: rings.map(({ ring }) => ring),
    move: (time: number, power: number) => {
      const way = (time / SECONDS) % 1;
      for (const { ring, behind, strength } of rings) {
        const height = Math.max(way * 1.08 - 0.03 - behind, 0);
        const width = widthAt(height) + 0.004;
        ring.position.y = height;
        ring.scale.set(width, 1, width);
        ring.material.opacity = strength * power * ease(0, 0.08, way) * (1 - ease(0.82, 0.96, way));
      }
    },
  };
};

/** The engines have a line look of their own, because their light flickers. */
const splitEngines = (segments: Float32Array) => {
  const engines: number[] = [];
  const body: number[] = [];
  for (let start = 0; start < segments.length; start += 6) {
    const line = segments.subarray(start, start + 6);
    (Math.max(line[1] ?? 0, line[4] ?? 0) < ENGINES ? engines : body).push(...line);
  }
  return { engines: new Float32Array(engines), body: new Float32Array(body) };
};

export const createRocketScene = async (options: StageOptions) => {
  const { lines: source, view, textured } = LANDING_MODELS.rocket;
  const { engines: engineLines, body } = splitEngines(await loadSegments(source));

  const scene = new Scene();
  const camera = new PerspectiveCamera(view.fov, 1, 1, 8);
  camera.position.z = view.distance;

  // Both models share one place, so a line of the hologram lies on the edge it describes
  const place = new Group();
  const rocket = new Group();
  const hull = new Group();
  rocket.rotation.order = 'ZXY';
  place.position.y = -0.5;
  hull.add(place);
  rocket.add(hull);
  scene.add(rocket);

  const hologram = makeLines(linesOf(body), { width: 1, opacity: 0.85 });
  const engines = makeLines(linesOf(engineLines), { width: 1, opacity: 0.85 });
  const backs = [hologram, engines].map((lines) => {
    showOutside(lines.material);
    return dimBehind(lines);
  });
  const widthAt = measureHull(body);
  const scan = createScan(widthAt);
  const details = createRocketDetails(widthAt);
  place.add(hologram, engines, details.group, ...scan.rings);
  const wake = createRocketWake();
  wake.jet.position.y = -0.5;
  rocket.add(wake.jet);
  scene.add(wake.stars);
  const mask = createGlitchMask();
  scene.add(mask.mesh);

  let startedAt: number | null = null;
  let last = 0;
  /** The distance flown so far: under power it grows faster. */
  let flow = 0;
  /** Where the visitor has scrolled and points, and where the rocket is on its way there. */
  const wanted = { scroll: 0, x: 0, y: 0 };
  const now = { scroll: 0, x: 0, y: 0 };

  const move = (seconds: number) => {
    const time = seconds - (startedAt ?? seconds);
    // A tab that was away for a while goes on where it was
    const delta = Math.min(seconds - last, 0.1);
    last = seconds;
    now.scroll = follow(now.scroll, wanted.scroll, LAG.scroll, delta);
    now.x = follow(now.x, wanted.x, LAG.pointer, delta);
    now.y = follow(now.y, wanted.y, LAG.pointer, delta);

    const calm = ease(0, START_SECONDS, time);
    const leaving = now.scroll;
    const thrust = ease(THRUST.from, THRUST.to, leaving);
    // On its way out it holds its course
    const loose = calm * (1 - 0.6 * thrust);
    const round = (time / LOOP.seconds) * Math.PI * 2;
    const lean = loose * (LOOP.lean * Math.sin(round) + WANDER.lean * sway(time, 9.7, 4.9));
    const nod = loose * (LOOP.nod * Math.cos(round) + WANDER.nod * sway(time, 7.9, 5.3));

    // The way of the turn is the area under its speed, so the soft start does not end with a jump
    const turned = time < START_SECONDS ? (time * time) / (2 * START_SECONDS) : time - START_SECONDS / 2;
    const turn =
      degToRad(view.turn) - (turned / TURN_SECONDS) * Math.PI * 2 - LEAVE.turn * leaving + POINTER.turn * now.x;
    const roll = degToRad(view.roll) + lean - LEAVE.roll * ease(0, 0.6, leaving) + POINTER.roll * now.x;
    const pitch = degToRad(view.pitch) + nod + LEAVE.pitch * leaving + POINTER.pitch * now.y;
    hull.rotation.y = turn;
    rocket.rotation.set(pitch, 0, -roll);

    // It gains a little on its course and falls back again
    const along = HOLD.along * loose * sway(time + 1.2, 5.6, 7.7) + LEAVE.climb * leaving ** 1.3;
    const aside = HOLD.aside * loose * sway(time, 6.9, 4.3);
    rocket.position.set(
      Math.sin(roll) * along + Math.cos(roll) * aside,
      Math.cos(roll) * along - Math.sin(roll) * aside - HOLD.down * calm,
      -HOLD.away * calm - LEAVE.away * leaving,
    );

    flow += delta * calm * (1 + THRUST.speed * thrust);
    const flicker = sway(time, 0.31, 0.47, 1.3);
    engines.material.opacity = 0.78 + 0.22 * flicker;
    for (const back of backs) back.value = 1 + (BACK - 1) * calm;
    details.show(calm);
    scan.move(time, calm);
    wake.stars.rotation.z = -degToRad(view.roll) - 0.35 * lean;
    wake.move(flow, time, turn, calm * (1 + THRUST.flame * thrust), calm);
  };

  const readScroll = () => {
    wanted.scroll = Math.min(Math.max(window.scrollY / window.innerHeight, 0), 1.2);
  };
  const readPointer = ({ clientX, clientY, pointerType }: PointerEvent) => {
    if (pointerType !== 'mouse') return;
    wanted.x = (clientX / window.innerWidth) * 2 - 1;
    wanted.y = (clientY / window.innerHeight) * 2 - 1;
  };
  readScroll();
  now.scroll = wanted.scroll;
  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('pointermove', readPointer, { passive: true });

  const stage = createStage({
    ...options,
    stencil: true,
    onResize: (width, height) => {
      // The whole rocket stays in view in a box of any shape, and the canvas reaches beyond that box
      camera.aspect = width / height;
      const half = (Math.tan(degToRad(view.fov) / 2) * ROCKET_OVERSCAN) / Math.min(camera.aspect, 1);
      camera.fov = radToDeg(Math.atan(half)) * 2;
      camera.updateProjectionMatrix();
    },
    draw: (renderer, seconds) => {
      startedAt ??= seconds;
      move(seconds);
      renderer.render(scene, camera);
      return true;
    },
  });
  stage.renderer.toneMapping = ACESFilmicToneMapping;

  let isDisposed = false;
  let model: Group | null = null;

  return {
    setActive: stage.setActive,
    /** The painted rocket is much larger than the lines, so it comes later. Glitches make sense only after it. */
    loadModel: async (): Promise<boolean> => {
      const { scene: loaded } = await new GLTFLoader().loadAsync(landingMediaUrl(textured));
      if (isDisposed) return false;
      const { renderer } = stage;
      loaded.traverse((node) => {
        if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
        const { material } = node;
        for (const map of [material.map, material.normalMap]) if (map) map.anisotropy = 8;
        showInside(material);
      });
      scene.environment = surroundings(renderer);
      const key = new DirectionalLight(0xffffff, 1.9);
      key.position.set(-3, 2, 3);
      const rim = new DirectionalLight(0xbfd4ff, 1.6);
      rim.position.set(3, 1, -2);
      scene.add(key, rim);

      loaded.visible = false;
      place.add(loaded);
      await warmUp(renderer, scene, camera, loaded);
      model = loaded;
      return !isDisposed;
    },
    glitch: (shapes: readonly GlitchShape[] | null) => {
      if (!model) return;
      mask.set(shapes);
      model.visible = mask.mesh.visible;
      stage.invalidate();
    },
    dispose: () => {
      isDisposed = true;
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('pointermove', readPointer);
      scene.environment?.dispose();
      disposeScene(scene);
      stage.dispose();
    },
  };
};

export type RocketScene = Awaited<ReturnType<typeof createRocketScene>>;
