/*
 * The whole Commander as one model: keys that light and go down, faders that move, and a screen that follows the scene. It
 * floats, and a hand can turn it.
 */
import {
  ACESFilmicToneMapping,
  Box3,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Ray,
  Raycaster,
  Scene,
  type Texture,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { DESK_FADER_REACH, DESK_FADERS, DESK_KEYS, DESK_VIEW } from '../constants/desk';
import { createDeskPose, DESK_TURN, type DeskAttention } from '../motion/desk-pose';
import { glide } from '../utils/desk.utils';
import { createDeskScreen, drawKey, loadScreenFonts } from './desk-screens';
import { createStage, disposeScene, pause, type StageOptions, warmUp } from './stage';

export type DeskState = {
  levels: readonly number[];
  scene: number;
  toggles: readonly boolean[];
  /** The faders move by themselves. */
  moving: boolean;
};

export type DeskLabels = { keys: readonly string[]; scenes: readonly string[]; manual: string };

/** Inside of the closed enclosure. The desk is never taken apart here, so nobody can see these parts. */
const INSIDE =
  /\/(inserts-(?!wedge)|screws-(boards|standoff|bracket|bar|antenna|clamp|plate|sk|collar|fader|pogo)|standoffs|nuts-|washers|battery|nfc-(clamp|ferrite)|board-(nfc|keys|key-side|lightbar|encoders-|deck|panel|ring)|speaker|key-plate|key-brackets|mic-gaskets|fader-(pads|straps)|latch-spring|light-sensor-(rod|seal|sleeve))/;

/** How long a fader takes by itself, and how quickly it follows a hand, in seconds. */
const GLIDE = { alone: 0.9, hand: 0.09 } as const;
/** A pressed key goes down by this much, in millimetres, stays there at least so long, and moves so quickly. */
const PRESS = { depth: 1.7, least: 0.11, seconds: 0.12 } as const;

/** Size of the desk once it floats: there has to be room for it in the picture. */
const FLOATING_SIZE = 0.92;
/** No corner of a turned desk comes closer to the edge of the picture, as a share of its half. */
const EDGE = 0.93;
/** The studio in the glass of the screens: as bright as on the other parts it would wash out what they show. */
const GLASS = 0.12;
/** Seen from above the desk reflects nothing of the studio, so the lights shine this much brighter there. */
const ABOVE = 0.7;
/** The controls can be caught a little beside them, in millimetres. */
const PADDING = { key: 0.5, fader: 4 } as const;

/** A dark studio with soft boxes, the same light as in the accepted picture. */
const studio = (renderer: WebGLRenderer): Texture => {
  const room = new Scene();
  const box = (
    color: number,
    strength: number,
    width: number,
    height: number,
    at: readonly [number, number, number],
  ) => {
    const mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: 2 }),
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.background = new Color(0x0b0b0d);
  box(0xffffff, 9, 5, 1.4, [-2.5, 4.5, 1.5]);
  box(0xfff1e2, 5, 4, 1.2, [4.5, 3, -1]);
  box(0xdfe8ff, 6, 8, 1, [0, 2.2, -5]);
  box(0xffffff, 1.6, 6, 2, [0, 1.5, 6]);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  disposeScene(room);
  return texture;
};

/** The light that throws the shadows hangs on the floating desk, so its shadows stay true without being drawn again. */
const addLights = (scene: Scene, floating: Group) => {
  const key = new DirectionalLight(0xffffff, 2.6);
  key.position.set(-0.6, 1.4, 0.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.1, far: 4 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.0012;
  floating.add(key, key.target);
  const cold = new DirectionalLight(0xdfe8ff, 1.4);
  cold.position.set(-2, 1.1, -3);
  const warm = new DirectionalLight(0xfff1e2, 0.9);
  warm.position.set(3, 0.9, -2);
  scene.add(cold, warm);
  return [key, cold, warm];
};

/** The clock of the page, in seconds, as in the frames. */
const now = () => performance.now() / 1000;

const meshOf = (root: Object3D, material: RegExp): Mesh<Mesh['geometry'], MeshStandardMaterial> => {
  let found: Mesh | undefined;
  root.traverse((node) => {
    if (node instanceof Mesh && node.material instanceof MeshStandardMaterial && material.test(node.material.name)) {
      found = node;
    }
  });
  if (!found) throw new Error(`The model has no material ${material}`);
  return found as Mesh<Mesh['geometry'], MeshStandardMaterial>;
};

const cornersOf = ({ min, max }: Box3): Vector3[] =>
  [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new Vector3(x, y, z))));

/** The box of a part in its own coordinates. */
const boxOf = (part: Object3D): Box3 => {
  part.updateWorldMatrix(true, true);
  const toPart = part.matrixWorld.clone().invert();
  const box = new Box3();
  part.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.geometry.computeBoundingBox();
    box.union(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld).applyMatrix4(toPart));
  });
  return box;
};

const screenOf = (mesh: { material: MeshStandardMaterial }): Texture => {
  const { emissiveMap } = mesh.material;
  if (!emissiveMap) throw new Error(`${mesh.material.name} has no picture`);
  return emissiveMap;
};

export const createDeskScene = async (
  options: StageOptions & {
    url: string;
    state: DeskState;
    labels: DeskLabels;
    /** The visitor wants less motion: only the hand moves the desk. */
    isStill: boolean;
    /** The desk stands in a new place on the picture. */
    onFrame?: () => void;
  },
) => {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const [{ scene: model }] = await Promise.all([loader.loadAsync(options.url), loadScreenFonts()]);

  const scene = new Scene();
  const { full, window: crop, fov, position, target } = DESK_VIEW;
  const camera = new PerspectiveCamera(fov, full.width / full.height, 0.05, 12);
  camera.position.set(...position);
  camera.lookAt(new Vector3(...target));
  camera.setViewOffset(full.width, full.height, crop.x, crop.y, crop.width, crop.height);

  /* GLTFLoader drops "/" from the names, so the parts are found by the id in their extras. */
  const parts = new Map<string, Object3D>();
  model.traverse((node) => {
    const { id } = node.userData as { id?: string };
    if (id) parts.set(id, node);
    if (id && INSIDE.test(id)) node.visible = false;
  });
  const partOf = (id: string) => {
    const part = parts.get(id);
    if (!part) throw new Error(`The model has no part ${id}`);
    return part;
  };

  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.castShadow = true;
    node.receiveShadow = true;
    const { material } = node;
    if (material instanceof MeshStandardMaterial && material.name === 'led-ring') {
      material.color.set(0x000000);
      material.emissive.set(0x22ff86);
      material.emissiveIntensity = 0.9;
    }
  });
  model.updateMatrixWorld(true);
  model.position.sub(new Box3().setFromObject(model).getCenter(new Vector3()));
  const corners = cornersOf(new Box3().setFromObject(model));
  const turned = new Group();
  turned.add(model);
  const floating = new Group();
  floating.add(turned);
  scene.add(floating);
  const lights = addLights(scene, floating).map((light) => ({
    light,
    atRest: light.position.clone(),
    strength: light.intensity,
  }));
  await pause();

  const faders = DESK_FADERS.map((id, index) => {
    const part = partOf(id);
    const box = boxOf(part);
    return {
      part,
      box,
      rest: part.position.y,
      // From the origin of the part to the middle of its cap, in the coordinates of its parent
      middle: box.getCenter(new Vector3()).applyMatrix4(part.matrix).sub(part.position),
      value: options.state.levels[index] ?? 50,
    };
  });
  const placeFaders = () => {
    for (const { part, rest, value } of faders) part.position.y = rest + (value / 50 - 1) * DESK_FADER_REACH;
  };
  placeFaders();

  const keys = DESK_KEYS.map((id) => {
    const part = partOf(id);
    const mesh = meshOf(part, /^screen-key/);
    return {
      part,
      mesh,
      box: boxOf(part),
      rest: part.position.z,
      depth: 0,
      source: screenOf(mesh),
      dark: mesh.material.clone(),
      // A lit screen shines by itself: the light of the studio and the tone mapping would turn its green to grey
      lit: new MeshBasicMaterial({ toneMapped: false }),
      pressedAt: -Infinity,
    };
  });
  const large = meshOf(partOf('3-core'), /^screen-7b$/);
  const screen = createDeskScreen(screenOf(large));
  large.material = large.material.clone();
  large.material.emissiveMap = screen.texture;

  const glass = [large.material, ...keys.map(({ dark }) => dark)];

  let { state, labels } = options;
  const showKeys = () =>
    keys.forEach((key, index) => {
      const isLit = index < labels.scenes.length ? index === state.scene : state.toggles[index - labels.scenes.length];
      key.mesh.material = (isLit ? key.lit : key.dark) as MeshStandardMaterial;
    });
  const drawScreen = () => {
    const { scenes, manual } = labels;
    screen.draw(scenes[state.scene] ?? '', scenes[(state.scene + 1) % scenes.length] ?? '', manual);
  };
  const drawKeys = () =>
    keys.forEach((key, index) => {
      const label = labels.keys[index] ?? '';
      key.dark.emissiveMap?.dispose();
      key.dark.emissiveMap = drawKey(label, false, key.source);
      key.lit.map?.dispose();
      key.lit.map = drawKey(label, true, key.source);
    });
  drawKeys();
  drawScreen();
  showKeys();

  /* The hand turns the desk round its own vertical axis, and round a level line across the picture. */
  const pose = createDeskPose();
  const UP = new Vector3(0, 1, 0);
  const ACROSS = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize();
  const AWAY = new Vector3().crossVectors(UP, ACROSS);
  const spin = new Quaternion();
  const lean = new Quaternion();
  const orient = (target: Quaternion, yaw: number, pitch: number, roll: number) =>
    target
      .setFromAxisAngle(ACROSS, MathUtils.degToRad(pitch))
      .multiply(spin.setFromAxisAngle(UP, MathUtils.degToRad(yaw)))
      .multiply(spin.setFromAxisAngle(AWAY, MathUtils.degToRad(roll)));

  /** The size at which the turned desk still fits the picture. */
  const point = new Vector3();
  const fittingSize = (largest: number): number => {
    let size = largest;
    for (let round = 0; round < 3; round += 1) {
      const reach = corners.reduce((most, corner) => {
        point.copy(corner).multiplyScalar(size).applyQuaternion(turned.quaternion).project(camera);
        return Math.max(most, Math.abs(point.x), Math.abs(point.y));
      }, 0);
      size = Math.min(largest, (size * EDGE) / reach);
    }
    return size;
  };

  let isStill = options.isStill;
  let attention: DeskAttention = 'none';
  let heldKey: number | null = null;
  let room = 0;
  const hasTurned = { yaw: NaN, pitch: NaN, room: NaN };
  /** Where the picture is in the window: -1 just above it, 1 just below it. */
  const passing = () => {
    const { top, height: own } = options.canvas.getBoundingClientRect();
    const share = (top + own / 2 - window.innerHeight / 2) / ((window.innerHeight + own) / 2);
    return Math.min(Math.max(share, -1), 1);
  };

  const place = (seconds: number, delta: number): boolean => {
    const next = pose.step(seconds, delta, { attention, passing: isStill ? 0 : passing(), isStill });
    const { x, y, z, yaw, pitch, roll } = next.float;
    floating.position.set(x, y, z);
    orient(floating.quaternion, yaw, pitch, roll);

    room = isStill ? room : glide(room, 1, delta, 2.5);
    if (next.yaw === hasTurned.yaw && next.pitch === hasTurned.pitch && room === hasTurned.room) return next.isMoving;
    Object.assign(hasTurned, { yaw: next.yaw, pitch: next.pitch, room });
    orient(turned.quaternion, next.yaw, next.pitch, 0);
    // The studio leans over with the desk, or its top would turn dull when it faces the viewer
    const above = Math.max(next.pitch, 0);
    lean.setFromAxisAngle(ACROSS, MathUtils.degToRad(above));
    for (const { light, atRest, strength } of lights) {
      light.position.copy(atRest).applyQuaternion(lean);
      light.intensity = strength * (1 + (ABOVE * above) / DESK_TURN.limits.pitch[1]);
    }
    scene.environmentRotation.setFromQuaternion(lean);
    for (const material of glass) material.envMapRotation.copy(scene.environmentRotation);
    // Without motion the desk stands as on its still picture, as long as it fits
    const isTurned = next.yaw !== 0 || next.pitch !== 0;
    const largest = MathUtils.lerp(1, FLOATING_SIZE, room);
    turned.scale.setScalar(room === 0 && !isTurned ? 1 : fittingSize(largest));
    renderer.shadowMap.needsUpdate = true;
    return next.isMoving;
  };

  let last: number | null = null;
  const stage = createStage({
    ...options,
    draw: (_, seconds) => {
      // After a pause the first step is a short one
      const delta = last === null ? 1 / 60 : Math.min(Math.max(seconds - last, 0), 0.1);
      let isMoving = false;
      faders.forEach((fader, index) => {
        const goal = state.levels[index] ?? fader.value;
        if (fader.value === goal) return;
        fader.value = glide(fader.value, goal, delta, state.moving ? GLIDE.alone : GLIDE.hand);
        isMoving = true;
      });
      if (isMoving) placeFaders();
      keys.forEach((key, index) => {
        const goal = heldKey === index || seconds - key.pressedAt < PRESS.least ? PRESS.depth : 0;
        if (key.depth === goal) return;
        key.depth = glide(key.depth, goal, delta, PRESS.seconds);
        key.part.position.z = key.rest - key.depth;
        isMoving = true;
      });
      if (isMoving || last === null) renderer.shadowMap.needsUpdate = true;
      if (place(seconds, delta)) isMoving = true;
      renderer.render(scene, camera);
      options.onFrame?.();
      last = isMoving ? seconds : null;
      return isMoving;
    },
  });
  const { renderer } = stage;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.8;
  await warmUp(renderer, scene, camera);
  // After that, because the reflections of the studio are not a picture to send to the graphics card
  for (const material of glass) {
    material.envMap = scene.environment;
    material.envMapIntensity = GLASS;
  }

  /* What the pointer meets. Places on the picture are in percent of it, from its left top corner. */
  type Place = readonly [number, number];
  const solids: Mesh[] = [];
  model.traverseVisible((node) => {
    if (node instanceof Mesh) solids.push(node);
  });
  const toPlace = (world: Vector3): Place => {
    world.project(camera);
    return [(world.x + 1) * 50, (1 - world.y) * 50];
  };
  const placesOf = (part: Object3D, box: Box3): Place[] =>
    cornersOf(box).map((corner) => toPlace(part.localToWorld(corner)));
  const caster = new Raycaster();
  const targets = [
    ...faders.map(({ part, box }, index) => ({ kind: 'fader' as const, index, part, box, padding: PADDING.fader })),
    ...keys.map(({ part, box }, index) => ({ kind: 'key' as const, index, part, box, padding: PADDING.key })),
  ];
  const hit = ([left, top]: Place) => {
    caster.setFromCamera(new Vector2(left / 50 - 1, 1 - top / 50), camera);
    const { origin } = caster.ray;
    let best: { kind: 'key' | 'fader'; index: number; distance: number } | null = null;
    const ray = new Ray();
    for (const { kind, index, part, box, padding } of targets) {
      ray.copy(caster.ray).applyMatrix4(part.matrixWorld.clone().invert());
      const met = ray.intersectBox(box.clone().expandByScalar(padding), new Vector3());
      if (!met) continue;
      const distance = part.localToWorld(met).distanceTo(origin);
      if (!best || distance < best.distance) best = { kind, index, distance };
    }
    if (!best) return null;
    // A knob or an edge may stand before it when the desk is turned
    const [first] = caster.intersectObjects(solids, false);
    if (first && first.distance < best.distance - 0.003) return null;
    return { kind: best.kind, index: best.index };
  };

  return {
    setActive: stage.setActive,
    hit,
    /** Where the middle of a cap is at 0 and at 100, with the desk as it stands now. */
    faderLine: (index: number): readonly [Place, Place] | null => {
      const fader = faders[index];
      if (!fader?.part.parent) return null;
      const { part, rest, middle } = fader;
      const at = (way: number) =>
        toPlace(part.parent!.localToWorld(new Vector3(part.position.x, rest + way, part.position.z).add(middle)));
      return [at(-DESK_FADER_REACH), at(DESK_FADER_REACH)];
    },
    keyPlaces: (index: number): Place[] => {
      const key = keys[index];
      return key ? placesOf(key.part, key.box) : [];
    },
    /** The position a fader shows, which may still be on its way. */
    faderValue: (index: number): number => faders[index]?.value ?? 0,
    /** Whether a hand works on the desk, or a pointer is near one of its controls. */
    attend: (next: DeskAttention) => {
      attention = next;
      stage.invalidate();
    },
    grab: () => {
      pose.hold(now());
      stage.invalidate();
    },
    /** The pointer went by this share of the width of the picture, right and down. */
    turn: (right: number, down: number) => {
      pose.turn(right * DESK_TURN.reach, down * DESK_TURN.reach, now());
      stage.invalidate();
    },
    letGo: () => {
      pose.release(now(), !isStill);
      stage.invalidate();
    },
    nudge: (yaw: number, pitch: number) => {
      pose.nudge(yaw, pitch, now(), !isStill);
      stage.invalidate();
    },
    goHome: () => {
      pose.goHome(!isStill);
      stage.invalidate();
    },
    touch: () => pose.touch(now()),
    setStill: (value: boolean) => {
      isStill = value;
      stage.invalidate();
    },
    /** Keeps a key down, until `null`. */
    hold: (index: number | null) => {
      heldKey = index;
      stage.invalidate();
    },
    update: (next: DeskState) => {
      const hasNewScene = next.scene !== state.scene;
      state = next;
      showKeys();
      if (hasNewScene) drawScreen();
      stage.invalidate();
    },
    relabel: (next: DeskLabels) => {
      labels = next;
      drawKeys();
      drawScreen();
      stage.invalidate();
    },
    press: (index: number) => {
      const key = keys[index];
      if (key) key.pressedAt = now();
      stage.invalidate();
    },
    dispose: () => {
      // Materials that are not on a part at the moment
      for (const { dark, lit } of keys) {
        for (const map of [dark.emissiveMap, lit.map]) map?.dispose();
        dark.dispose();
        lit.dispose();
      }
      scene.environment?.dispose();
      disposeScene(scene);
      stage.dispose();
    },
  };
};

export type DeskScene = Awaited<ReturnType<typeof createDeskScene>>;
