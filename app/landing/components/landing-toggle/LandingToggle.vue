<script setup lang="ts">
import type { LandingToggleProps } from '.';

const props = defineProps<LandingToggleProps>();
defineEmits<{ toggle: [] }>();
</script>

<template>
  <button
    type="button"
    class="bg-surface gap-md px-x-lg text-on-surface flex min-h-[6.4rem] w-full items-center justify-between border text-left"
    :class="props.pressed ? 'border-accent' : 'border-landing-muted'"
    :aria-pressed="props.pressed"
    @click="$emit('toggle')"
  >
    <span class="text-body-lg">{{ props.label }}</span>
    <span
      class="font-mono text-landing-label uppercase"
      :class="props.pressed ? 'text-accent' : 'text-landing-muted'"
      >{{ props.state }}</span
    >
  </button>
</template>
