<script setup lang="ts">
import type { MediaImageName } from '~/composables/useMedia';
import { ENCODER, SCREEN_KEY } from '~/data/commander';

const { t, n } = useI18n();

const DETAILS = ['screenkey', 'knob-ring', 'fader', 'choc', 'ports'] as const;

const details = computed(() =>
  DETAILS.map((id, index) => ({
    id,
    wide: index === 0,
    image: `detail-${id}` as MediaImageName,
    body: t(`commander.details.${id}.body`, { diagonal: n(SCREEN_KEY.diagonalInches), leds: ENCODER.ringLeds }),
  })),
);
</script>

<template>
  <ul class="gap-x-md gap-y-xxx-huge grid grid-cols-1 md:grid-cols-2">
    <li
      v-for="{ id, wide, image, body } in details"
      :key="id"
      :class="{ 'md:col-span-2': wide }"
    >
      <PictureText
        :name="image"
        :alt="t(`commander.details.${id}.alt`)"
        :title="t(`commander.details.${id}.title`)"
        :sizes="wide ? '100vw' : '(min-width: 768px) 50vw, 100vw'"
      >
        {{ body }}
      </PictureText>
    </li>
  </ul>
</template>
