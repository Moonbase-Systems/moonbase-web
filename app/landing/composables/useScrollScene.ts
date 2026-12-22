import { useMediaQuery } from '@vueuse/core';

import { MOTION_QUERY } from '../constants/motion';
import { createScrollScene, type ScrollSceneOptions } from '../motion/scroll-scene';

type UseScrollSceneOptions = Omit<ScrollSceneOptions, 'trigger'> & {
  /** Puts the section back to its plain look when motion is no longer wanted. */
  onEnd?: () => void;
};

/** Ties a section to the scroll for as long as the screen is large enough and motion is welcome. */
export const useScrollScene = (
  trigger: Readonly<Ref<HTMLElement | null>>,
  { onEnd, ...options }: UseScrollSceneOptions,
): void => {
  const canMove = useMediaQuery(MOTION_QUERY, { ssrWidth: 0 });
  let stop: (() => void) | null = null;
  let attempt = 0;

  const end = () => {
    attempt += 1;
    stop?.();
    if (stop) onEnd?.();
    stop = null;
  };

  const begin = async () => {
    if (!trigger.value) return;
    const own = ++attempt;
    try {
      const dispose = await createScrollScene({ ...options, trigger: trigger.value });
      if (own === attempt) stop = dispose;
      else dispose();
    } catch (error) {
      // Without the script the first picture of the scene stays
      console.warn('A scene of the front page does not follow the scroll', error);
    }
  };

  onMounted(() => {
    watch(canMove, (can) => (can ? void begin() : end()), { immediate: true });
  });
  onBeforeUnmount(end);
};
