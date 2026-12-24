<script setup lang="ts">
import { useGlitches } from '../../composables/useGlitches';
import { useModel } from '../../composables/useModel';
import { MOTION_QUERY } from '../../constants/motion';
import { whenIdle } from '../../utils/idle.utils';

const host = useTemplateRef<HTMLElement>('host');

const { scene, isReady, isVisible } = useModel(host, {
  query: MOTION_QUERY,
  load: async (options) => {
    // It covers the window from the start, but nothing flies over the first view: the rocket goes first
    await whenIdle();
    const { createSkyScene } = await import('../../three/sky-scene');
    return createSkyScene(options);
  },
});

useGlitches(
  () => isReady.value && isVisible.value,
  // The satellite across its box
  { area: [0.04, 0.3, 0.96, 0.7], aspect: 1, cell: 0.055, clusters: 5 },
  (shapes) => scene.value?.glitch(shapes),
);
</script>

<template>
  <!-- Over the lines and the stars of the sections, under their texts and panels. -->
  <div
    ref="host"
    class="pointer-events-none fixed inset-0 z-[5]"
    aria-hidden="true"
    :data-sky-ready="isReady || undefined"
  />
</template>
