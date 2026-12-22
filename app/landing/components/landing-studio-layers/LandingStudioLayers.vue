<script setup lang="ts">
import { landingMediaUrl, STUDIO_LAYERS, STUDIO_SIZE } from '../../constants/media';
import { STUDIO_PLATES } from '../../constants/studio';

const { t, locale } = useI18n();

const percent = (value: number, whole: number) => `${((value / whole) * 100).toFixed(4)}%`;

const layers = computed(() =>
  STUDIO_LAYERS[locale.value].map(({ id, file, x, y, width, height }) => ({
    id,
    src: landingMediaUrl(file),
    width,
    height,
    plate: STUDIO_PLATES[id],
    box: {
      left: percent(x, STUDIO_SIZE.width),
      top: percent(y, STUDIO_SIZE.height),
      width: percent(width, STUDIO_SIZE.width),
      height: percent(height, STUDIO_SIZE.height),
    },
  })),
);
</script>

<template>
  <!-- Real screenshots of Studio, one per part of the interface. Flat, they make the whole screen. -->
  <div
    role="img"
    :aria-label="t('landing.studio.alt')"
    data-studio-object
    class="relative aspect-video w-full [transform-style:preserve-3d]"
  >
    <div
      v-for="layer in layers"
      :key="layer.id"
      :data-layer="layer.id"
      class="absolute"
      :style="layer.box"
    >
      <span
        v-if="layer.plate"
        data-plate
        class="bg-surface absolute inset-0 opacity-0"
        :class="layer.plate === 'framed' ? 'border-line border' : ''"
      />
      <img
        :src="layer.src"
        :width="layer.width"
        :height="layer.height"
        alt=""
        loading="lazy"
        decoding="async"
        class="absolute inset-0 size-full"
      />
    </div>
  </div>
</template>
