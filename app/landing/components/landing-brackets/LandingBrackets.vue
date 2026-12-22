<script setup lang="ts">
import { LANDING_BRACKET_CORNERS, type LandingBracketsProps, landingBracketVariants } from '.';

const props = withDefaults(defineProps<LandingBracketsProps>(), { size: 'medium' });
</script>

<template>
  <span
    v-for="corner in LANDING_BRACKET_CORNERS"
    :key="corner"
    :class="[landingBracketVariants({ size: props.size }), corner]"
    aria-hidden="true"
  />
</template>
