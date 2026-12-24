import { useMediaQuery } from '@vueuse/core';

import { MODEL_QUERY } from '../constants/motion';
import type { StageOptions } from '../three/stage';
import { hasGraphicsCard } from '../utils/graphics.utils';
import { inTurn, useEarly } from './useEarly';
import { usePresence } from './usePresence';

type ModelScene = { setActive: (value: boolean) => void; dispose: () => void };

type UseModelOptions<Scene> = {
  /** Loads the scene, and three.js with it. */
  load: (options: StageOptions) => Promise<Scene>;
  /** On top of a screen that is large enough. */
  query?: string;
  margin?: string;
};

/**
 * Puts a canvas with a 3D scene into `host` once the page is quiet, or at once when the visitor comes near. The picture that was there before stays until
 * `isReady`, and it comes back when WebGL is taken away. Without a graphics card the picture is all there is.
 */
export const useModel = <Scene extends ModelScene>(
  host: Readonly<Ref<HTMLElement | null>>,
  { load, query = MODEL_QUERY, margin }: UseModelOptions<Scene>,
) => {
  const scene = shallowRef<Scene | null>(null);
  const isReady = ref(false);
  const { isNear, isVisible } = usePresence(host, { margin });
  const isEarly = useEarly();
  const isWanted = useMediaQuery(query, { ssrWidth: 0 });

  let canvas: HTMLCanvasElement | null = null;
  let attempt = 0;
  let hasFailed = false;

  const stop = () => {
    attempt += 1;
    scene.value?.dispose();
    scene.value = null;
    isReady.value = false;
    canvas?.remove();
    canvas = null;
  };
  const fail = (error?: unknown) => {
    hasFailed = true;
    if (error) console.warn('A 3D picture of the front page stays a still one', error);
    stop();
  };

  const start = async () => {
    if (!host.value || canvas || hasFailed || !hasGraphicsCard()) return;
    const own = ++attempt;
    // Always a new one: a canvas gives its context only once
    canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 size-full';
    canvas.setAttribute('aria-hidden', 'true');
    host.value.append(canvas);
    try {
      const loaded = await load({
        canvas,
        onReady: () => {
          if (own === attempt) isReady.value = true;
        },
        onLost: () => fail(),
      });
      if (own !== attempt) return loaded.dispose();
      loaded.setActive(isVisible.value);
      scene.value = loaded;
    } catch (error) {
      if (own === attempt) fail(error);
    }
  };

  onMounted(() => {
    watch(
      [isNear, isWanted, isEarly],
      ([near, wanted, early]) => {
        if (!wanted) stop();
        else if (near) void start();
        else if (early) inTurn(async () => isWanted.value && start());
      },
      { immediate: true },
    );
  });
  watch(isVisible, (visible) => scene.value?.setActive(visible));
  onBeforeUnmount(stop);

  return { scene, isReady, isVisible };
};
