/**
 * Everything small that flies over the front page, on one canvas as large as the window: the satellite, the asteroid,
 * the passing rocks and the visit of the car. One pixel of the page is one unit of the scene at depth 0. Nothing is drawn
 * while none of them is in the window.
 */
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Group,
  MathUtils,
  type Object3D,
  PerspectiveCamera,
  Scene,
} from 'three';

import { ASTEROID_FLIGHT, CAR_PLACE, FLYBYS, SATELLITE_FLIGHT, type SkyFlight } from '../constants/sky';
import { along, follow, passage, type Point, sway } from '../motion/flight';
import type { GlitchShape } from '../motion/glitch';
import { type CarVisit, createCarVisit } from './car';
import { createGlitchMask } from './glitch-mask';
import { createRock } from './rock';
import { createSatellite } from './satellite';
import { createStage, disposeScene, pause, type StageOptions, warmUp } from './stage';
import { surroundings } from './surroundings';

const { degToRad, lerp } = MathUtils;

const LENS = 26;
const LAG = 5.5;
/** A calm scene in the window does not need the full sharpness of a screen. */
const MAX_PIXEL_RATIO = 1.5;
/** The car does not come for a visitor who scrolls faster than this, in pixels in a second. */
const HURRY = 2200;
/** The satellite is this wide in its own units. */
const SATELLITE_WIDTH = 6.2;

type Look = { width: number; height: number; /** Size of the page against a window 1440 wide. */ scale: number };
type Flyer = {
  flight: SkyFlight;
  object: Object3D;
  /** Where it is on its way, following the scroll. */
  share: number;
  /** Behind the first one of its flight, as a part of the way, and beside it in pixels. */
  behind: number;
  aside: number;
  size: number;
  turn: (seconds: number, share: number) => void;
  /** Where it was drawn last: the middle in shares of the window, the size in pixels. */
  seen: { x: number; y: number; size: number };
};

type SkyOptions = StageOptions & {
  /** The car lies over the lines between the questions, but never over an answer that is open. */
  onFront: (isInFront: boolean) => void;
};

export const createSkyScene = async (options: SkyOptions) => {
  const scene = new Scene();
  const camera = new PerspectiveCamera(LENS, 1, 10, 10000);
  const look: Look = { width: 1, height: 1, scale: 1 };
  const flyers: Flyer[] = [];
  const mask = createGlitchMask();
  scene.add(mask.mesh);

  const sun = new DirectionalLight(0xfff6e9, 2.6);
  sun.position.set(-0.42, 0.82, 0.6);
  const bounce = new DirectionalLight(0x22ff86, 0.4);
  bounce.position.set(0.8, -0.6, 0.2);
  scene.add(sun, bounce);

  /* The page: where its sections are, read again only when its height changes. */
  const tops = new Map<string, number>();
  const measure = () => {
    for (const id of [...flyers.map(({ flight }) => flight.section), CAR_PLACE.section]) {
      const section = document.getElementById(id);
      if (section) tops.set(id, section.getBoundingClientRect().top + window.scrollY);
    }
  };
  const topOf = (section: string) => (tops.get(section) ?? Infinity) - window.scrollY;

  const satellite = createSatellite();
  const createFlyers = async () => {
    const add = (flight: SkyFlight, object: Object3D, rest: Partial<Flyer> & Pick<Flyer, 'turn'>) => {
      object.visible = false;
      scene.add(object);
      flyers.push({ flight, object, share: NaN, behind: 0, aside: 0, size: 1, seen: { x: 0, y: 0, size: 0 }, ...rest });
    };

    const holder = new Group();
    holder.add(satellite.object);
    add(SATELLITE_FLIGHT, holder, {
      size: 1 / SATELLITE_WIDTH,
      turn: (seconds, share) => {
        // Around a view that shows the wings: seen from their end they would be nothing but a line
        satellite.object.rotation.set(
          degToRad(17 + 12 * sway(seconds, 8, 13)),
          degToRad(-34 + 44 * sway(seconds, 10) + 70 * (share - 0.5)),
          degToRad(-7 + 11 * sway(seconds, 9, 6) - 26 * (share - 0.5)),
        );
        satellite.move(seconds, 0.7 * Math.sin((seconds / 7) * Math.PI * 2) + 1.6 * (share - 0.5));
      },
    });

    const tumble =
      (rock: Object3D, period: number, turns: number, start: number) => (seconds: number, share: number) => {
        rock.rotation.set(
          0.5 + start + 0.5 * sway(seconds, period * 1.7),
          start * 2 + (seconds / period + turns * share) * Math.PI * 2,
          0.35 + (seconds / (period * 2.6)) * Math.PI * 2,
        );
      };
    const asteroid = createRock({ seed: 41, detail: 58 });
    add(ASTEROID_FLIGHT, asteroid, { size: 0.45, turn: tumble(asteroid, 15, 0.7, 0) });
    await pause();

    const pebbles = [createRock({ seed: 7, detail: 26 }), createRock({ seed: 23, detail: 26 })];
    FLYBYS.forEach((flyby, index) =>
      flyby.rocks.forEach((rock, position) => {
        const pebble = pebbles[(index + position) % pebbles.length]!.clone();
        add(flyby, pebble, {
          behind: rock.behind,
          aside: rock.aside,
          size: rock.size * 0.45,
          turn: tumble(pebble, 6.5 + 2 * position, 1, index + position),
        });
      }),
    );
  };

  /** Moves one thing and says whether any of it is in the window. */
  const fly = (flyer: Flyer, seconds: number, delta: number): boolean => {
    const { flight, object, behind, aside, size, turn, seen } = flyer;
    const { width, height, scale } = look;
    const top = topOf(flight.section);
    const wanted = passage(top, height, [flight.from, flight.to]);
    const isPassing = wanted > -0.25 && wanted < 1.25;
    // It joins the way where the page is: after a jump of the page nothing hurries across the window
    flyer.share = isPassing && Number.isFinite(flyer.share) ? follow(flyer.share, wanted, LAG, delta) : wanted;
    object.visible = false;
    if (!isPassing) return false;

    const share = flyer.share - behind;
    const [x, y] = along(flight.way, share);
    const { reach, periods } = flight.drift;
    const [first, middle, last] = flight.size;
    const near = Math.min(Math.max(share, 0), 1) * 2;
    const pixels = (near < 1 ? lerp(first, middle, near) : lerp(middle, last, near - 1)) * scale;
    const place: Point = [
      x * width + (reach[0] * sway(seconds, periods[0]) + aside * 0.4) * scale,
      top + (y + reach[1] * sway(seconds + 2, periods[1], periods[0]) + aside) * scale,
    ];
    const half = pixels * 0.6;
    if (place[0] < -half || place[0] > width + half || place[1] < -half || place[1] > height + half) return isPassing;
    Object.assign(seen, { x: place[0] / width, y: place[1] / height, size: pixels });
    object.visible = true;
    object.position.set(place[0] - width / 2, height / 2 - place[1], 0);
    object.scale.setScalar(pixels * size);
    turn(seconds, share);
    return true;
  };

  let isDisposed = false;
  let car: CarVisit | null = null;
  let carState: 'none' | 'loading' | 'failed' | 'ready' = 'none';
  let carBegan: number | null = null;
  /** Once per pass: it comes again only after the visitor has gone well away. */
  let isCarDue = true;

  const loadCar = async () => {
    carState = 'loading';
    try {
      const loaded = await createCarVisit();
      if (isDisposed) return disposeScene(loaded.object);
      loaded.move(1.4, 1);
      scene.add(loaded.object);
      loaded.object.position.set(0, 0, -20000);
      await warmUp(stage.renderer, scene, camera, loaded.object);
      loaded.object.visible = false;
      car = loaded;
      carState = 'ready';
      stage.invalidate();
    } catch (error) {
      carState = 'failed';
      console.warn('The car of the front page does not come', error);
    }
  };

  let lastScroll = 0;
  let lastLook = 0;
  /** Pixels in a second. */
  const readSpeed = (seconds: number) => {
    const speed = Math.abs(window.scrollY - lastScroll) / Math.max(seconds - lastLook, 1e-3);
    lastScroll = window.scrollY;
    lastLook = seconds;
    return speed;
  };

  const driveCar = (seconds: number): boolean => {
    const speed = readSpeed(seconds);
    const { width, height, scale } = look;
    const y = topOf(CAR_PLACE.section) + CAR_PLACE.y * scale;
    const middle = y / height;
    if (!Number.isFinite(y)) return false;
    if (carState === 'none' && middle < 3 && middle > -2) void loadCar();
    if (Math.abs(middle - 0.5) > CAR_PLACE.away) isCarDue = true;
    if (!car) return false;
    if (carBegan === null) {
      const [from, to] = CAR_PLACE.window;
      if (!isCarDue || middle < from || middle > to) return false;
      // Whoever only rushes past would miss it
      if (speed > HURRY) return true;
      carBegan = seconds;
      isCarDue = false;
    }
    const time = seconds - carBegan;
    if (time >= car.length || middle < -0.6 || middle > 1.6) {
      carBegan = null;
      car.object.visible = false;
      options.onFront(false);
      return false;
    }
    options.onFront(!document.querySelector(`#${CAR_PLACE.section} [open]`));
    car.move(time, scale);
    // On whole pixels, so its thin lines stay sharp
    car.object.position.set(Math.round(CAR_PLACE.x * width) - width / 2, height / 2 - Math.round(y), 0);
    return true;
  };

  let last = 0;
  const stage = createStage({
    ...options,
    stencil: true,
    maxPixelRatio: MAX_PIXEL_RATIO,
    onResize: (width, height) => {
      Object.assign(look, { width, height, scale: Math.min(Math.max(width / 1440, 0.72), 1.25) });
      camera.aspect = width / height;
      camera.position.z = height / 2 / Math.tan(degToRad(LENS) / 2);
      camera.updateProjectionMatrix();
      measure();
    },
    draw: (renderer, seconds) => {
      // The first frame after a rest is not a long one
      const delta = Math.min(seconds - last, 0.1);
      last = seconds;
      let isBusy = false;
      for (const flyer of flyers) isBusy = fly(flyer, seconds, delta) || isBusy;
      isBusy = driveCar(seconds) || isBusy;
      renderer.render(scene, camera);
      return isBusy;
    },
  });
  stage.renderer.toneMapping = ACESFilmicToneMapping;
  scene.environment = surroundings(stage.renderer);

  await createFlyers();
  measure();
  for (const { object } of flyers) object.visible = true;
  await warmUp(stage.renderer, scene, camera);
  for (const { object } of flyers) object.visible = false;

  const wake = () => stage.invalidate();
  window.addEventListener('scroll', wake, { passive: true });
  const observer = new ResizeObserver(() => {
    measure();
    wake();
  });
  observer.observe(document.body);

  const [flyingSatellite] = flyers;
  return {
    setActive: stage.setActive,
    /** Shapes in shares of the box around the satellite. */
    glitch: (shapes: readonly GlitchShape[] | null) => {
      const { x, y, size } = flyingSatellite!.seen;
      const isSeen = shapes !== null && flyingSatellite!.object.visible;
      if (!isSeen && !mask.mesh.visible) return;
      mask.set(
        isSeen
          ? shapes.map((shape) =>
              shape.map(
                ([a, b]) => [x + ((a - 0.5) * size) / look.width, y + ((b - 0.5) * size) / look.height] as const,
              ),
            )
          : null,
      );
      satellite.showLines(isSeen);
      wake();
    },
    dispose: () => {
      isDisposed = true;
      window.removeEventListener('scroll', wake);
      observer.disconnect();
      scene.environment?.dispose();
      disposeScene(scene);
      stage.dispose();
    },
  };
};

export type SkyScene = Awaited<ReturnType<typeof createSkyScene>>;
