<script setup lang="ts">
import type { LandingPointsProps } from '.';

const props = defineProps<LandingPointsProps>();
</script>

<template>
  <div class="gap-xxxx-lg flex flex-wrap">
    <div
      v-for="{ title, text } in props.points"
      :key="title"
      class="border-line gap-xxx-sm pt-md flex min-w-0 flex-[1_1_24rem] flex-col border-t"
    >
      <h3 class="text-on-surface text-landing-subtitle">{{ title }}</h3>
      <p class="text-body-md text-on-surface-dim">{{ text }}</p>
    </div>
  </div>
</template>
