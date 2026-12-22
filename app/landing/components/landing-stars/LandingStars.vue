<script setup lang="ts">
import { makeStars } from '../../utils/stars.utils';
import type { LandingStarsProps } from '.';

const props = defineProps<LandingStarsProps>();

const stars = makeStars(props.field);
</script>

<template>
  <svg
    class="pointer-events-none absolute inset-0 size-full"
    aria-hidden="true"
    :viewBox="`0 0 ${props.field.width} ${props.field.height}`"
    preserveAspectRatio="xMidYMid slice"
  >
    <circle
      v-for="(star, index) in stars"
      :key="index"
      class="landing-star fill-on-surface"
      :cx="star.x"
      :cy="star.y"
      :r="star.radius"
      :style="{ animationDelay: `-${star.delay}s` }"
    />
  </svg>
</template>
