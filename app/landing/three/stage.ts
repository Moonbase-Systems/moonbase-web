/**
 * The renderer that all 3D pictures of the front page use. A frame is drawn only when somebody asks for it and the
 * picture is on the screen, so a still scene costs nothing.
 */
import { type Camera, Material, type Object3D, type Scene, Texture, WebGLRenderer } from 'three';

const MAX_PIXEL_RATIO = 1.75;

export type StageOptions = {
  canvas: HTMLCanvasElement;
  /** The browser took the graphics context away: the still picture has to come back. */
  onLost: () => void;
  /** The first frame is on the canvas. */
  onReady: () => void;
};

type StageSetup = StageOptions & {
  /** The hologram and the textured model are cut out of each other. */
  stencil?: boolean;
  /** A picture as large as the window needs fewer pixels. */
  maxPixelRatio?: number;
  /** Draws one frame, `seconds` on the clock of the page. Returns whether the next one is needed right away. */
  draw: (renderer: WebGLRenderer, seconds: number) => boolean;
  onResize?: (width: number, height: number) => void;
};

export const createStage = ({
  canvas,
  stencil = false,
  maxPixelRatio = MAX_PIXEL_RATIO,
  draw,
  onResize,
  onLost,
  onReady,
}: StageSetup) => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, stencil });
  renderer.setClearColor(0x000000, 0);

  let frame = 0;
  let isActive = false;
  let isDirty = true;
  let isReady = false;
  let isDisposed = false;

  const tick = (milliseconds: number) => {
    frame = 0;
    if (isDisposed || !isActive) return;
    isDirty = draw(renderer, milliseconds / 1000);
    if (!isReady) {
      isReady = true;
      onReady();
    }
    if (isDirty) request();
  };
  const request = () => {
    if (isActive && !frame && !isDisposed) frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
    renderer.setSize(width, height, false);
    onResize?.(width, height);
    // A new size empties the canvas, so waiting for the next frame would show a gap
    if (isReady && isActive) draw(renderer, performance.now() / 1000);
    isDirty = true;
    request();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const lose = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', lose);

  return {
    renderer,
    /** Something in the scene has changed. */
    invalidate: () => {
      isDirty = true;
      request();
    },
    setActive: (value: boolean) => {
      isActive = value;
      if (isActive && isDirty) request();
    },
    dispose: () => {
      isDisposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', lose);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
};

export type Stage = ReturnType<typeof createStage>;

/** Compiles the shaders and sends the textures one by one, with a pause in between, so nothing holds up the page. */
export const warmUp = async (renderer: WebGLRenderer, scene: Scene, camera: Camera, root: Object3D = scene) => {
  await renderer.compileAsync(scene, camera);
  for (const texture of texturesOf(root)) {
    await pause();
    renderer.initTexture(texture);
  }
};

/** Lets the browser draw and answer the visitor. */
export const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

const materialsOf = (root: Object3D): Set<Material> => {
  const found = new Set<Material>();
  root.traverse((node) => {
    const { material } = node as { material?: Material | Material[] };
    for (const item of [material].flat()) if (item instanceof Material) found.add(item);
  });
  return found;
};

const texturesOf = (root: Object3D): Set<Texture> =>
  new Set([...materialsOf(root)].flatMap((material) => Object.values(material).filter(isTexture)));

const isTexture = (value: unknown): value is Texture => value instanceof Texture;

export const disposeScene = (root: Object3D): void => {
  texturesOf(root).forEach((texture) => texture.dispose());
  materialsOf(root).forEach((material) => material.dispose());
  root.traverse((node) => (node as { geometry?: { dispose: () => void } }).geometry?.dispose());
};
