<script setup lang="ts">
import { usePresence } from '../../composables/usePresence';
import { makeStars } from '../../utils/stars.utils';
import type { LandingStarsProps } from '.';

const props = defineProps<LandingStarsProps>();

const stars = makeStars(props.field);

/* The browser would go on repainting stars that nobody sees. */
const root = useTemplateRef<HTMLElement>('root');
const { isVisible } = usePresence(root);
</script>

<template>
  <svg
    ref="root"
    class="pointer-events-none absolute inset-0 size-full"
    aria-hidden="true"
    :viewBox="`0 0 ${props.field.width} ${props.field.height}`"
    preserveAspectRatio="xMidYMid slice"
  >
    <circle
      v-for="(star, index) in stars"
      :key="index"
      class="fill-on-surface"
      :class="isVisible ? 'landing-star' : 'opacity-60'"
      :cx="star.x"
      :cy="star.y"
      :r="star.radius"
      :style="{ animationDelay: `-${star.delay}s` }"
    />
  </svg>
</template>
