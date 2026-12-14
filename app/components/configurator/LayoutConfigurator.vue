<script setup lang="ts">
import { rowControls, rowWidth, TILT_ANGLE } from '~/data/commander';

import { type Configuration, CONTENTS, pickVariant, PLACES, STANDS, VARIANTS } from './model';

const { t, n } = useI18n();

const variant = shallowRef(VARIANTS[0]);

const groups = computed(() => [
  group('place', PLACES),
  group('contents', CONTENTS),
  group('stand', STANDS, { angle: TILT_ANGLE }),
]);

const alt = computed(() =>
  t('configurator.alt', {
    place: t(`configurator.place.${variant.value.place}`),
    contents: t(`configurator.contents.${variant.value.contents}`),
    stand: t(`configurator.stand.${variant.value.stand}`, { angle: TILT_ANGLE }),
  }),
);

const values = computed(() => {
  const { faders, encoders, chocKeys, screenKeys } = rowControls(variant.value.row);
  return [
    { id: 'width', value: n(rowWidth(variant.value.row)), unit: 'mm' },
    { id: 'faders', value: faders },
    { id: 'encoders', value: encoders },
    { id: 'keys', value: chocKeys },
    { id: 'screenKeys', value: screenKeys },
  ];
});

function group<Axis extends keyof Configuration>(
  axis: Axis,
  options: readonly Configuration[Axis][],
  params: Record<string, number> = {},
) {
  return {
    axis,
    title: t(`configurator.${axis}.title`),
    options: options.map((option) => ({
      option,
      label: t(`configurator.${axis}.${option}`, params),
      selected: variant.value[axis] === option,
      pick: () => (variant.value = pickVariant(variant.value, { [axis]: option })),
    })),
  };
}
</script>

<template>
  <PageSection :title="t('configurator.title')">
    <div class="gap-md lg:gap-x-xx-lg flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_32rem] lg:grid-rows-[auto_1fr]">
      <!-- Stays in view on narrow screens, where the options are below it -->
      <div class="bg-surface py-xxx-sm sticky top-0 z-10 lg:static lg:py-0">
        <MediaStill
          :name="variant.image"
          :alt="alt"
          sizes="(min-width: 1024px) 75vw, 100vw"
          class="border-line aspect-video w-full border object-cover"
        />
      </div>

      <div class="gap-md flex flex-col lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <BaseOptionGroup
          v-for="{ axis, title, options } in groups"
          :key="axis"
          :title="title"
        >
          <BaseOptionButton
            v-for="{ option, label, selected, pick } in options"
            :key="option"
            :label="label"
            :class="['min-h-xx-huge md:min-h-huge', selected ? 'border-accent text-accent bg-transparent' : '']"
            :aria-pressed="selected"
            @click="pick"
          />
        </BaseOptionGroup>
        <p class="text-body-sm text-on-surface-dim">{{ t('configurator.note') }}</p>
      </div>

      <div class="gap-x-sm md:gap-md grid grid-cols-2 content-start md:grid-cols-5">
        <BaseMetric
          v-for="{ id, value, unit } in values"
          :key="id"
          :label="t(`configurator.values.${id}`)"
          :value="value"
          :unit="unit"
          class="min-w-0 max-md:first:col-span-2"
        />
      </div>
    </div>
  </PageSection>
</template>
