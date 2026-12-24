/* The hologram of the engine over its film: the same camera, so its lines lie on the edges in the picture. */
import {
  DoubleSide,
  GreaterDepth,
  Group,
  LessEqualDepth,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
} from 'three';

import { LANDING_MODELS } from '../constants/media';
import type { GlitchShape } from '../motion/glitch';
import { createGlitchMask, showInside } from './glitch-mask';
import { loadLines, loadSolid, makeLines } from './lines';
import { createStage, disposeScene, type StageOptions, warmUp } from './stage';

/** The background of the page: inside of the shapes the body of the engine turns into it. */
const DARK = 0x050004;

export const createEngineScene = async (options: StageOptions) => {
  const { lines, solid, camera: lens, object } = LANDING_MODELS.engine;
  const [lineGeometry, solidGeometry] = await Promise.all([loadLines(lines), loadSolid(solid, lines)]);

  const scene = new Scene();
  const camera = new PerspectiveCamera(lens.fov, lens.aspect, lens.near, lens.far);
  camera.position.set(...lens.position);
  camera.quaternion.set(...lens.quaternion);

  const engine = new Group();
  engine.matrixAutoUpdate = false;
  engine.matrix.copy(new Matrix4().fromArray(object));
  scene.add(engine);

  const body = new Mesh(
    solidGeometry,
    new MeshBasicMaterial({
      color: DARK,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 4,
    }),
  );
  const seen = makeLines(lineGeometry, { width: 1.2, opacity: 0.95, depth: LessEqualDepth });
  const hidden = makeLines(lineGeometry, { width: 1, opacity: 0.1, depth: GreaterDepth });
  for (const part of [body, seen, hidden]) {
    showInside(part.material);
    part.frustumCulled = false;
    engine.add(part);
  }
  seen.renderOrder = 1;
  hidden.renderOrder = 2;

  const mask = createGlitchMask();
  scene.add(mask.mesh);

  const stage = createStage({
    ...options,
    stencil: true,
    draw: (renderer) => {
      renderer.render(scene, camera);
      return false;
    },
  });
  await warmUp(stage.renderer, scene, camera);
  engine.visible = false;

  return {
    setActive: stage.setActive,
    glitch: (shapes: readonly GlitchShape[] | null) => {
      mask.set(shapes);
      engine.visible = mask.mesh.visible;
      stage.invalidate();
    },
    dispose: () => {
      disposeScene(scene);
      stage.dispose();
    },
  };
};

export type EngineScene = Awaited<ReturnType<typeof createEngineScene>>;
