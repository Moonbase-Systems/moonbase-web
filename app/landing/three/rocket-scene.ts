/* The rocket at the top of the page: a hologram of green lines, and the painted one that shows through the glitches. */
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  type WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { LANDING_MODELS, landingMediaUrl } from '../constants/media';
import type { GlitchShape } from '../motion/glitch';
import { createGlitchMask, showInside, showOutside } from './glitch-mask';
import { loadLines, makeLines } from './lines';
import { createStage, disposeScene, type StageOptions, warmUp } from './stage';

/** The rocket turns this far to each side of its first position and back, so its name never turns away. */
const SWING = MathUtils.degToRad(16);
const SWING_SECONDS = 28;

/** Darkness with two soft panels and a touch of the green of the page. */
const surroundings = (renderer: WebGLRenderer) => {
  const room = new Scene();
  const panel = (
    color: number,
    strength: number,
    at: readonly [number, number, number],
    width: number,
    height: number,
  ) => {
    const mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: 2 }),
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.background = new Color(0x0b0b0e);
  panel(0xffffff, 3.6, [-6, 3, 4], 4, 9);
  panel(0xdfe8ff, 2.5, [6, 2, -3], 3, 9);
  panel(0x22ff86, 0.7, [5, -4, 3], 4, 3);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  disposeScene(room);
  return texture;
};

export const createRocketScene = async (options: StageOptions) => {
  const { lines: source, view, textured } = LANDING_MODELS.rocket;
  const geometry = await loadLines(source);

  const scene = new Scene();
  const camera = new PerspectiveCamera(view.fov, 1, 1, 5);
  camera.position.z = view.distance;

  // Both models share one place, so a line of the hologram lies on the edge it describes
  const place = new Group();
  const rocket = new Group();
  rocket.rotation.order = 'ZXY';
  rocket.rotation.set(MathUtils.degToRad(view.pitch), MathUtils.degToRad(view.turn), -MathUtils.degToRad(view.roll));
  place.position.y = -0.5;
  rocket.add(place);
  scene.add(rocket);

  const hologram = makeLines(geometry, { width: 1, opacity: 0.85 });
  showOutside(hologram.material);
  place.add(hologram);
  const mask = createGlitchMask();
  scene.add(mask.mesh);

  let startedAt: number | null = null;
  const stage = createStage({
    ...options,
    stencil: true,
    onResize: (width, height) => {
      // The whole rocket stays in view in a box of any shape
      camera.aspect = width / height;
      const half = Math.tan(MathUtils.degToRad(view.fov) / 2) / Math.min(camera.aspect, 1);
      camera.fov = MathUtils.radToDeg(Math.atan(half)) * 2;
      camera.updateProjectionMatrix();
    },
    draw: (renderer, seconds) => {
      startedAt ??= seconds;
      const phase = ((seconds - startedAt) / SWING_SECONDS) * Math.PI * 2;
      rocket.rotation.y = MathUtils.degToRad(view.turn) + Math.sin(phase) * SWING;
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
      scene.environment?.dispose();
      disposeScene(scene);
      stage.dispose();
    },
  };
};

export type RocketScene = Awaited<ReturnType<typeof createRocketScene>>;
