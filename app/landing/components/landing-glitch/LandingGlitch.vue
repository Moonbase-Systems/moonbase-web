<script setup lang="ts">
import { useGlitches } from '../../composables/useGlitches';
import { usePresence } from '../../composables/usePresence';
import { glitchClipPath } from '../../motion/glitch';
import type { LandingGlitchProps } from '.';

const props = defineProps<LandingGlitchProps>();

const root = useTemplateRef<HTMLElement>('root');
const { isVisible } = usePresence(root);
const clip = ref<string>();

useGlitches(
  () => isVisible.value,
  { area: [0.06, 0.05, 0.9, 0.92], aspect: 3 / 4, cell: 0.075, clusters: 6 },
  (shapes) => {
    clip.value = shapes ? glitchClipPath(shapes) : undefined;
  },
);
</script>

<template>
  <div
    ref="root"
    class="relative size-full"
  >
    <img
      :src="props.base"
      :alt="props.alt"
      loading="lazy"
      decoding="async"
      class="absolute inset-0 size-full object-contain"
    />
    <!-- The dark plate behind the lines hides the picture under them, and only there. -->
    <img
      :src="props.over"
      alt=""
      loading="lazy"
      decoding="async"
      class="absolute inset-0 size-full object-contain"
      :class="clip ? '' : 'invisible'"
      :style="{ clipPath: clip }"
    />
  </div>
</template>
