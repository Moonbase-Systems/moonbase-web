<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core';

import { type Glint, glintCount, planGlint } from '../../motion/glints';
import { spaceAt } from '../../utils/space.utils';

type Star = Glint & { key: number; x: number; y: number };

/** Places tried for one flash. In a window full of things it stays dark until the next time. */
const TRIES = 6;
const EDGE = 12;

const motion = usePreferredReducedMotion();
const stars = ref<(Star | null)[]>([]);
const timers: number[] = [];
let key = 0;

const findPlace = () => {
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    const x = EDGE + Math.random() * (document.documentElement.clientWidth - 2 * EDGE);
    const y = EDGE + Math.random() * (window.innerHeight - 2 * EDGE);
    if (spaceAt(x, y) === 'empty') return { x, y: y + window.scrollY };
  }
  return null;
};

const plan = (index: number) => {
  const glint = planGlint(Math.random);
  timers[index] = window.setTimeout(() => {
    const place = document.hidden ? null : findPlace();
    if (place) stars.value[index] = { ...glint, ...place, key: (key += 1) };
    else plan(index);
  }, glint.wait);
};
const end = (index: number) => {
  stars.value[index] = null;
  plan(index);
};
const stop = () => {
  timers.forEach((timer) => window.clearTimeout(timer));
  timers.length = 0;
  stars.value = [];
};

onMounted(() => {
  watch(
    motion,
    (value) => {
      stop();
      if (value === 'reduce') return;
      stars.value = Array.from({ length: glintCount(window.innerWidth, window.innerHeight) }, () => null);
      stars.value.forEach((_, index) => plan(index));
    },
    { immediate: true },
  );
});
onBeforeUnmount(stop);
</script>

<template>
  <!-- As high as the page and under all of its sections, so a star stays where it is while the page moves. -->
  <div
    class="pointer-events-none absolute inset-0"
    aria-hidden="true"
  >
    <template
      v-for="(star, index) in stars"
      :key="index"
    >
      <span
        v-if="star"
        :key="star.key"
        class="landing-glint"
        :class="{ 'landing-glint-rays': star.hasRays }"
        :style="{
          left: `${star.x}px`,
          top: `${star.y}px`,
          width: `${star.size}px`,
          height: `${star.size}px`,
          animationDuration: `${star.life}ms`,
        }"
        @animationend="end(index)"
      />
    </template>
  </div>
</template>

<style scoped>
.landing-glint {
  position: absolute;
  border-radius: 50%;
  animation: landing-glint ease-in-out both;
  background: rgb(var(--color-on-surface));
}

/* Two thin rays and a bright middle */
.landing-glint-rays {
  border-radius: 0;
  background:
    radial-gradient(closest-side, rgb(var(--color-on-surface)) 12%, transparent 34%),
    radial-gradient(50% 0.9px, rgb(var(--color-on-surface)), transparent),
    radial-gradient(0.9px 50%, rgb(var(--color-on-surface)), transparent);
}

@keyframes landing-glint {
  0%,
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.3);
  }

  38% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }

  52% {
    opacity: 0.45;
  }

  64% {
    opacity: 0.9;
    transform: translate(-50%, -50%) scale(0.9);
  }
}
</style>
