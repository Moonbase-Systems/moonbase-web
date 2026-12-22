import { usePreferredReducedMotion } from '@vueuse/core';

import { createGlitches, type GlitchLook, type GlitchShape } from '../motion/glitch';

/** Plays glitches while `isOn` says so, and never for a visitor who wants less motion. */
export const useGlitches = (
  isOn: () => boolean,
  look: GlitchLook,
  show: (shapes: GlitchShape[] | null) => void,
): void => {
  const motion = usePreferredReducedMotion();
  const glitches = createGlitches(() => look, show);

  onMounted(() => {
    watch(
      () => isOn() && motion.value !== 'reduce',
      (on) => (on ? glitches.start() : glitches.stop()),
      { immediate: true },
    );
  });
  onBeforeUnmount(glitches.stop);
};
