<script setup lang="ts">
import { useStepTour } from '~/composables/useStepTour';
import { ROW_CONNECTOR, ROW_LOCK } from '~/data/commander';

import { DOCKING_STEPS, dockingState, type DockingStep } from './model';

const { t, n } = useI18n();

const root = useTemplateRef<HTMLElement>('root');
const tour = useStepTour({ id: 'docking', steps: DOCKING_STEPS, root });

const state = computed(() => dockingState(tour.frame.value));
const step = computed(() => tour.current.value ?? DOCKING_STEPS[0].id);

const millimetres = (value: number) => n(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const labels = computed(
  () =>
    Object.fromEntries(DOCKING_STEPS.map(({ id }) => [id, t(`docking.steps.${id}.label`)])) as Record<
      DockingStep,
      string
    >,
);

const text = computed(() =>
  t(`docking.steps.${step.value}.text`, {
    draw: millimetres(ROW_LOCK.draw),
    dwell: millimetres(ROW_LOCK.dwell),
  }),
);

/** The detail that shows the current step. Below the `xl` width only this one fits with readable labels. */
const FOCUS: Record<DockingStep, 'front' | 'lock' | 'connector'> = {
  align: 'front',
  lower: 'front',
  draw: 'lock',
  contact: 'connector',
  bus: 'connector',
  undock: 'lock',
};
const DETAILS = ['front', 'lock', 'connector'] as const;
const focus = computed(() => FOCUS[step.value]);
</script>

<template>
  <PageSection :title="t('docking.title')">
    <div
      ref="root"
      class="gap-xx-lg flex flex-col"
    >
      <!-- A screen reader hears the steps that the visitor starts, not the ones that play by themselves -->
      <p
        class="text-body-md min-h-[9.6rem] md:min-h-[4.8rem] xl:min-h-[2.4rem]"
        :aria-live="tour.autoplaying.value ? 'off' : 'polite'"
      >
        {{ text }}
      </p>

      <div
        class="gap-x-md gap-y-md lg:gap-x-xx-lg grid md:grid-cols-[minmax(0,1fr)_28rem] lg:grid-cols-[minmax(0,1fr)_32rem]"
      >
        <div
          role="img"
          :aria-label="t('docking.figure')"
          class="gap-md flex min-w-0 flex-col"
        >
          <BaseFrame
            :label="t('docking.views.whole')"
            class="p-x-sm"
          >
            <DockingPlan
              :state="state"
              view="whole"
            />
          </BaseFrame>

          <div class="gap-md grid xl:grid-cols-3">
            <BaseFrame
              v-for="detail in DETAILS"
              :key="detail"
              :label="t(`docking.views.${detail}`)"
              :active="detail === focus"
              class="p-x-sm"
              :class="detail === focus ? '' : 'max-xl:hidden'"
            >
              <DockingFront
                v-if="detail === 'front'"
                :state="state"
                class="mx-auto max-w-[52rem]"
              />
              <DockingPlan
                v-else
                :state="state"
                :view="detail"
                class="mx-auto max-w-[52rem]"
              />
            </BaseFrame>
          </div>
        </div>

        <StepTour
          :tour="tour"
          :title="t('docking.tour')"
          :labels="labels"
          class="self-start md:row-span-2"
        />

        <div class="gap-md flex min-w-0 flex-col">
          <div class="gap-x-sm md:gap-md grid grid-cols-2 xl:grid-cols-4">
            <BaseMetric
              :label="t('docking.values.gap')"
              :value="millimetres(state.gap)"
              unit="mm"
              class="min-w-0"
            />
            <BaseMetric
              :label="t('docking.values.slider')"
              :value="millimetres(state.slider)"
              unit="mm"
              class="min-w-0"
            />
            <BaseMetric
              :label="t('docking.values.contacts')"
              :value="`${state.contacts} / ${ROW_CONNECTOR.pins.length}`"
              class="min-w-0"
            />
            <BaseMetric
              :label="t('docking.values.bus')"
              :value="state.bus === 'off' ? null : t(`docking.bus.${state.bus}`)"
              class="min-w-0"
            />
          </div>
          <p class="text-body-lg">{{ t('docking.idea') }}</p>
        </div>
      </div>
    </div>
  </PageSection>
</template>
