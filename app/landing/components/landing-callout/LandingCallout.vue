<script setup lang="ts">
import LandingLabel from '../landing-label/LandingLabel.vue';
import type { LandingCalloutProps } from '.';

const props = defineProps<LandingCalloutProps>();

const percent = (value = 0) => `${(value * 100).toFixed(2)}%`;
</script>

<template>
  <!-- Only in the journey, over the film: a list below repeats the texts on the plain page. -->
  <div
    data-callout
    class="absolute hidden journey:block"
    :style="{ left: percent(props.point[0]), bottom: percent(1 - (props.point[1] ?? 0)), height: percent(props.rise) }"
  >
    <span
      data-callout-line
      class="bg-on-surface absolute bottom-0 left-0 h-full w-px origin-bottom"
      aria-hidden="true"
    />
    <span
      data-callout-point
      class="bg-accent -bottom-tiny -left-tiny size-xxx-sm absolute"
      aria-hidden="true"
    />
    <div
      data-callout-text
      class="gap-tiny flex w-max flex-col"
      :class="props.side === 'left' ? 'pr-x-sm -translate-x-full items-end text-right' : 'pl-x-sm'"
    >
      <LandingLabel tone="accent">{{ props.label }}</LandingLabel>
      <p class="text-numeric-md text-on-surface max-w-[22rem]">{{ props.title }}</p>
    </div>
  </div>
</template>
