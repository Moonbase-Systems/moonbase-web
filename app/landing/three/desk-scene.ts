/* The whole Commander as one model: keys that light and go down, faders that move, and a screen that follows the scene. */
import {
  ACESFilmicToneMapping,
  Box3,
  Color,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  type Texture,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { DESK_FADER_REACH, DESK_FADERS, DESK_KEYS, DESK_VIEW } from '../constants/desk';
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
/** A pressed key goes down by this much, in millimetres, and comes back in this many seconds. */
const PRESS = { depth: 1.7, seconds: 0.26 } as const;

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

const addLights = (scene: Scene) => {
  const key = new DirectionalLight(0xffffff, 2.6);
  key.position.set(-0.6, 1.4, 0.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.1, far: 4 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.0012;
  scene.add(key, key.target);
  const cold = new DirectionalLight(0xdfe8ff, 1.4);
  cold.position.set(-2, 1.1, -3);
  const warm = new DirectionalLight(0xfff1e2, 0.9);
  warm.position.set(3, 0.9, -2);
  scene.add(cold, warm);
};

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

const screenOf = (mesh: { material: MeshStandardMaterial }): Texture => {
  const { emissiveMap } = mesh.material;
  if (!emissiveMap) throw new Error(`${mesh.material.name} has no picture`);
  return emissiveMap;
};

export const createDeskScene = async (
  options: StageOptions & { url: string; state: DeskState; labels: DeskLabels },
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
  scene.add(model);
  addLights(scene);
  await pause();

  const faders = DESK_FADERS.map((id, index) => {
    const part = partOf(id);
    return { part, rest: part.position.y, value: options.state.levels[index] ?? 50 };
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
      rest: part.position.z,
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

  let last: number | null = null;
  const stage = createStage({
    ...options,
    draw: (renderer, seconds) => {
      // After a pause the first step is a short one
      const delta = last === null ? 1 / 60 : Math.min(seconds - last, 0.1);
      let isMoving = false;
      faders.forEach((fader, index) => {
        const goal = state.levels[index] ?? fader.value;
        fader.value = glide(fader.value, goal, delta, state.moving ? GLIDE.alone : GLIDE.hand);
        if (fader.value !== goal) isMoving = true;
      });
      placeFaders();
      for (const key of keys) {
        const share = Math.min((seconds - key.pressedAt) / PRESS.seconds, 1);
        key.part.position.z = key.rest - Math.sin(share * Math.PI) * PRESS.depth;
        if (share < 1) isMoving = true;
      }
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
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

  return {
    setActive: stage.setActive,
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
      if (key) key.pressedAt = performance.now() / 1000;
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
