<script setup lang="ts">
import { type LandingButtonProps, landingButtonVariants } from '.';

const props = withDefaults(defineProps<LandingButtonProps>(), { variant: 'secondary' });
</script>

<template>
  <a
    :href="props.href"
    :class="landingButtonVariants({ variant: props.variant })"
  >
    <slot />
  </a>
</template>
