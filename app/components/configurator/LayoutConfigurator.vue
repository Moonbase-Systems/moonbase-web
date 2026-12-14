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
    <div class="gap-md lg:gap-xx-lg grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_32rem]">
      <div class="gap-md flex min-w-0 flex-col">
        <MediaStill
          :name="variant.image"
          :alt="alt"
          sizes="(min-width: 1024px) 75vw, 100vw"
          class="border-line aspect-video w-full border object-cover"
        />
        <div class="gap-x-sm md:gap-md grid grid-cols-2 md:grid-cols-5">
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

      <div class="gap-md flex flex-col">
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
    </div>
  </PageSection>
</template>
