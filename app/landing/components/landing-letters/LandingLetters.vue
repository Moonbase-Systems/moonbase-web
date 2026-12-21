<script setup lang="ts">
import type { LandingLettersProps } from '.';

const props = defineProps<LandingLettersProps>();

/* The letters are numbered through the whole text, so the wave does not start again with each word. */
const words = computed(() => {
  let order = 0;
  return props.text.split(' ').map((word) => Array.from(word, (letter) => ({ letter, order: order++ })));
});
</script>

<template>
  <span class="sr-only">{{ props.text }}</span>
  <!-- Plain CSS moves the letters (landing.css): they are in place before any script loads. -->
  <span aria-hidden="true">
    <template
      v-for="(word, index) in words"
      :key="index"
    >
      {{ ' '
      }}<span class="landing-word"
        ><span
          v-for="{ letter, order } in word"
          :key="order"
          class="landing-letter"
          :style="{ '--letter': order }"
          >{{ letter }}</span
        ></span
      >
    </template>
  </span>
</template>
