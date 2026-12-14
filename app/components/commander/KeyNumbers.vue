<script setup lang="ts">
import { DISPLAY, ENCODER, FADER, LAYOUTS, MODULES, rowControls, rowWidth, SCREEN_KEY } from '~/data/commander';

const { t, n } = useI18n();

const controls = rowControls(LAYOUTS.B1);

const numbers = computed(() => [
  {
    key: 'width',
    value: n(rowWidth(LAYOUTS.B1)),
    unit: 'mm',
    note: t('commander.numbers.widthNote', { depth: n(MODULES.core.size.depth) }),
  },
  { key: 'display', value: `${DISPLAY.diagonalInches}″`, note: t('commander.numbers.displayNote', { ...DISPLAY }) },
  { key: 'faders', value: controls.faders, note: t('commander.numbers.fadersNote', { ...FADER }) },
  { key: 'encoders', value: controls.encoders, note: t('commander.numbers.encodersNote', { ...ENCODER }) },
  { key: 'screenKeys', value: controls.screenKeys, note: t('commander.numbers.screenKeysNote', { ...SCREEN_KEY }) },
  { key: 'chocKeys', value: controls.chocKeys, note: t('commander.numbers.chocKeysNote') },
]);
</script>

<template>
  <ul class="gap-md grid grid-cols-2 lg:grid-cols-3">
    <li
      v-for="{ key, value, unit, note } in numbers"
      :key="key"
      class="grid"
    >
      <BaseMetric
        :label="t(`commander.numbers.${key}`)"
        :value="value"
        :unit="unit"
        :note="note"
      />
    </li>
  </ul>
</template>
