<script setup lang="ts">
import { getMediaImage, type MediaImageName } from '~/composables/useMedia';

const props = withDefaults(
  defineProps<{
    name: MediaImageName;
    alt: string;
    /** Width of the image in the layout, as in the `sizes` attribute. */
    sizes?: string;
    /** For the main image of the first screen: loads at once, with high priority. */
    priority?: boolean;
  }>(),
  { sizes: '100vw', priority: false },
);

defineOptions({ inheritAttrs: false });

const image = computed(() => getMediaImage(props.name));
</script>

<template>
  <picture class="contents">
    <source
      :srcset="image.avifSrcset"
      :sizes="sizes"
      type="image/avif"
    />
    <source
      :srcset="image.webpSrcset"
      :sizes="sizes"
      type="image/webp"
    />
    <img
      v-bind="$attrs"
      :src="image.src"
      :alt="alt"
      :width="image.width"
      :height="image.height"
      :loading="priority ? 'eager' : 'lazy'"
      :fetchpriority="priority ? 'high' : undefined"
      decoding="async"
    />
  </picture>
</template>
