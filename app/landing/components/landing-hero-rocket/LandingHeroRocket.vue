<script setup lang="ts">
import { useGlitches } from '../../composables/useGlitches';
import { useModel } from '../../composables/useModel';
import { LANDING_MODELS, landingMediaUrl } from '../../constants/media';
import { MOTION_QUERY, ROCKET_OVERSCAN } from '../../constants/motion';
import { whenIdle } from '../../utils/idle.utils';
import type { LandingHeroRocketProps } from '.';

const props = defineProps<LandingHeroRocketProps>();

const host = useTemplateRef<HTMLElement>('host');
const hasModel = ref(false);

const { scene, isReady, isVisible } = useModel(host, {
  query: MOTION_QUERY,
  load: async (options) => {
    await whenIdle();
    const { createRocketScene } = await import('../../three/rocket-scene');
    return createRocketScene(options);
  },
});

watch(isReady, async (ready) => {
  hasModel.value = false;
  if (!ready) return;
  await whenIdle();
  try {
    hasModel.value = (await scene.value?.loadModel()) ?? false;
  } catch (error) {
    console.warn('The rocket stays a hologram', error);
  }
});

useGlitches(
  () => hasModel.value && isVisible.value,
  // The rocket lies across its box from the lower left to the upper right
  { area: [0.29, 0.17, 0.71, 0.83], aspect: 1, cell: 0.034 / ROCKET_OVERSCAN, clusters: 9 },
  (shapes) => scene.value?.glitch(shapes),
);
</script>

<template>
  <div class="relative size-full">
    <img
      :src="landingMediaUrl(LANDING_MODELS.rocket.still)"
      :alt="props.alt"
      width="1440"
      height="1440"
      decoding="async"
      fetchpriority="high"
      class="size-full object-contain"
      :class="isReady ? 'opacity-0' : ''"
    />
    <!-- Larger than the picture, so that the rocket can fly out of it. -->
    <div
      ref="host"
      class="pointer-events-none absolute -inset-[20%]"
    />
  </div>
</template>
