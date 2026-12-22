<script setup lang="ts">
import type { LandingWipeProps } from '.';

const props = defineProps<LandingWipeProps>();
const lines = computed(() => props.text.split('\n'));
</script>

<template>
  <!-- `reveal` and `wipe` in motion/beats.ts uncover the lines; only `wipe` uses the block. The space keeps the lines apart for a screen reader. -->
  <span
    v-for="(line, index) in lines"
    :key="index"
    class="block"
  >
    <span
      data-wipe-line
      class="relative inline-block"
      ><span
        data-wipe-text
        class="inline-block"
        >{{ line }}</span
      >{{ ' '
      }}<span
        data-wipe-block
        aria-hidden="true"
        class="bg-accent absolute inset-0 hidden origin-left scale-x-0 journey:block"
      />
    </span>
  </span>
</template>
