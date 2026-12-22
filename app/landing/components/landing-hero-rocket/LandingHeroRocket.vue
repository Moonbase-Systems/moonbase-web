<script setup lang="ts">
import { useGlitches } from '../../composables/useGlitches';
import { useModel } from '../../composables/useModel';
import { LANDING_MODELS, landingMediaUrl } from '../../constants/media';
import { MOTION_QUERY } from '../../constants/motion';
import type { LandingHeroRocketProps } from '.';

const props = defineProps<LandingHeroRocketProps>();

const host = useTemplateRef<HTMLElement>('host');
const hasModel = ref(false);

/* The page comes first: the rocket waits until the browser has nothing else to do. */
const whenIdle = () =>
  new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 2500 });
    else setTimeout(resolve, 400);
  });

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
  { area: [0.2, 0.04, 0.78, 0.96], aspect: 1, cell: 0.034, clusters: 9 },
  (shapes) => scene.value?.glitch(shapes),
);
</script>

<template>
  <div
    ref="host"
    class="relative size-full"
  >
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
  </div>
</template>
