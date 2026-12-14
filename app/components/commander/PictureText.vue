<script setup lang="ts">
import type { MediaImageName } from '~/composables/useMedia';

/** Render with a caption under it. */
defineProps<{ name: MediaImageName; alt: string; title?: string; sizes?: string }>();
</script>

<template>
  <div class="gap-md flex flex-col">
    <MediaStill
      :name="name"
      :alt="alt"
      :sizes="sizes"
      class="border-line aspect-video w-full border object-cover"
    />
    <h3
      v-if="title"
      class="text-title font-light"
    >
      {{ title }}
    </h3>
    <p class="text-body-lg max-w-prose"><slot /></p>
  </div>
</template>
