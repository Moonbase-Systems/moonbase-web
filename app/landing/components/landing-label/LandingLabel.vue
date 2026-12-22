<script setup lang="ts">
import type { LandingLabelProps, LandingLabelTone } from '.';

const props = withDefaults(defineProps<LandingLabelProps>(), { as: 'span', tone: 'dim' });

const TONES: Record<LandingLabelTone, string> = {
  dim: 'text-landing-muted',
  bright: 'text-on-surface',
  accent: 'text-accent',
  warning: 'text-warning',
};
</script>

<template>
  <component
    :is="props.as"
    class="font-mono text-landing-label uppercase"
    :class="TONES[props.tone]"
  >
    <slot />
  </component>
</template>
