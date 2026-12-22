<script setup lang="ts">
import { useIntervalFn, useMediaQuery } from '@vueuse/core';

import LandingLabel from '../landing-label/LandingLabel.vue';

const { t } = useI18n();

const FPS = 25;
const START = 7.48; // seconds
const CORNERS = ['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2'] as const;
const CORNERS_BELOW = ['bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-b-2 border-r-2'] as const;

const time = ref(START);
const root = useTemplateRef<HTMLElement>('root');
const isCalm = useMediaQuery('(prefers-reduced-motion: reduce)');

const timecode = computed(() => {
  const pad = (value: number) => String(Math.floor(value)).padStart(2, '0');
  return [time.value / 3600, (time.value / 60) % 60, time.value % 60, (time.value % 1) * FPS].map(pad).join(':');
});

/* Runs only while the frame is on the screen. */
let last = 0;
const { pause, resume } = useIntervalFn(
  () => {
    const now = performance.now();
    time.value += (now - last) / 1000;
    last = now;
  },
  1000 / FPS,
  { immediate: false },
);
useIntersectionObserver(root, ([entry]) => {
  if (!entry?.isIntersecting || isCalm.value) return pause();
  last = performance.now();
  resume();
});
</script>

<template>
  <!-- The picture seen through a camera. Only a decoration, so it is hidden from screen readers. -->
  <div
    ref="root"
    aria-hidden="true"
    class="inset-md lg:inset-xxxx-lg pointer-events-none absolute hidden lg:block"
  >
    <span
      v-for="corner in [...CORNERS, ...CORNERS_BELOW]"
      :key="corner"
      class="border-accent size-xxx-huge absolute"
      :class="corner"
    />
    <LandingLabel
      tone="bright"
      class="left-xx-lg top-x-lg gap-xxx-sm absolute flex items-center"
    >
      <span class="bg-accent size-xxx-sm rounded-full" />
      {{ t('landing.finale.camera.live') }}
    </LandingLabel>
    <LandingLabel
      tone="bright"
      class="right-xx-lg top-x-lg absolute tabular-nums"
    >
      {{ t('landing.finale.camera.unit') }} · {{ timecode }}
    </LandingLabel>
    <LandingLabel
      tone="bright"
      class="bottom-x-lg left-xx-lg absolute"
    >
      {{ t('landing.finale.camera.place') }}
    </LandingLabel>
    <LandingLabel
      tone="bright"
      class="bottom-x-lg right-xx-lg absolute"
    >
      {{ t('landing.finale.camera.format') }}
    </LandingLabel>
  </div>
</template>
