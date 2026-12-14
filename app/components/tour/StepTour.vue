<script setup lang="ts" generic="Id extends string">
import type { StepTour, TourMode, TourStepStatus } from '~/utils/step-tour';

const props = defineProps<{
  tour: StepTour<Id>;
  title: string;
  /** Short name of every step. */
  labels: Readonly<Record<Id, string>>;
}>();

const { t } = useI18n();

const MODES: readonly TourMode[] = ['auto', 'manual'];

const root = useTemplateRef<HTMLElement>('root');

const steps = computed(() =>
  props.tour.timeline.spans.map(({ id }, index) => ({
    id,
    number: index + 1,
    label: props.labels[id],
    status: props.tour.status(index),
  })),
);
const finished = computed(() => props.tour.live.value === steps.value.length);
const pressedMode = computed(() => (props.tour.canAutoplay.value ? props.tour.mode.value : 'manual'));

const inert = 'cursor-default bg-transparent hover:bg-transparent';
const buttonClass: Record<TourStepStatus, string> = {
  done: `${inert} text-on-surface-dim hover:border-transparent`,
  running: `${inert} border-accent text-accent`,
  next: 'border-on-surface-dim',
  locked: `${inert} border-dashed border-line text-on-surface-dim hover:border-line`,
};
const numberClass: Record<TourStepStatus, string> = {
  done: 'text-on-surface-dim',
  running: 'text-accent',
  next: 'text-on-surface',
  locked: 'text-on-surface-dim',
};

function run(status: TourStepStatus) {
  if (status === 'next') {
    props.tour.next();
  }
}

// The keyboard focus follows the step that can be started, but never while the tour moves by itself.
watch(
  () => props.tour.live.value,
  () => {
    const focused = document.activeElement;
    if (!props.tour.autoplaying.value && focused?.closest('[data-tour-step]') && root.value?.contains(focused)) {
      root.value.querySelector<HTMLElement>('[data-tour-live]')?.focus({ preventScroll: true });
    }
  },
  { flush: 'post' },
);
</script>

<template>
  <div
    ref="root"
    role="group"
    :aria-label="title"
    class="gap-md flex flex-col"
  >
    <BaseOptionGroup :title="title">
      <ol class="gap-tiny flex flex-col">
        <li
          v-for="{ id, number, label, status } in steps"
          :key="id"
          class="gap-x-sm flex items-center"
        >
          <span
            class="text-label w-md duration-short shrink-0 font-mono tabular-nums transition-colors"
            :class="numberClass[status]"
            aria-hidden="true"
          >
            {{ number }}
          </span>
          <BaseOptionButton
            data-tour-step
            :data-tour-live="status === 'next' ? '' : undefined"
            :label="label"
            :class="['min-h-xx-huge md:min-h-huge', buttonClass[status]]"
            :aria-current="status === 'running' ? 'step' : undefined"
            :aria-disabled="status !== 'next'"
            :tabindex="status === 'next' ? 0 : -1"
            @click="run(status)"
          />
        </li>
      </ol>
    </BaseOptionGroup>

    <div class="gap-md flex flex-wrap items-center justify-between">
      <div
        role="group"
        :aria-label="t('tour.mode')"
        class="gap-x-sm text-label flex items-center font-mono uppercase"
      >
        <button
          v-for="mode in MODES"
          :key="mode"
          type="button"
          :aria-pressed="pressedMode === mode"
          :disabled="mode === 'auto' && !tour.canAutoplay.value"
          class="py-x-sm duration-short focus-visible:ring-accent focus-visible:ring-offset-surface disabled:text-on-surface-dim border-b uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
          :class="
            pressedMode === mode
              ? 'border-accent text-on-surface'
              : 'text-on-surface-dim enabled:hover:text-accent border-transparent'
          "
          @click="tour.setMode(mode)"
        >
          {{ t(`tour.modes.${mode}`) }}
        </button>
      </div>
      <button
        type="button"
        data-tour-step
        :data-tour-live="finished ? '' : undefined"
        class="text-label py-x-sm duration-short hover:text-accent focus-visible:ring-accent focus-visible:ring-offset-surface font-mono uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        :class="finished ? 'text-on-surface' : 'text-on-surface-dim'"
        @click="tour.restart()"
      >
        {{ t('tour.restart') }}
      </button>
    </div>
  </div>
</template>
